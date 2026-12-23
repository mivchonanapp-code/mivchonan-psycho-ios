#!/usr/bin/env python3
"""Keeps an app's App Store Connect pages in line with its store/ folder: appstore.json, the listing file and the screenshots.
`check` only reads and lists every difference; `apply` makes App Store Connect match; `bundle-id` registers the bundle ID.
It never submits for App Review, and never prints the review contact details. See appstore/README.md.
"""
from __future__ import annotations

import argparse
import base64
import datetime as dt
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import traceback
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from pathlib import Path

API_BASE = os.environ.get('ASC_API_BASE', 'https://api.appstoreconnect.apple.com')
EDITABLE = {'PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'INVALID_BINARY'}
LIVE_INFO = {'READY_FOR_DISTRIBUTION', 'READY_FOR_SALE', 'REPLACED_WITH_NEW_INFO'}
PRIVATE = {'contactFirstName', 'contactLastName', 'contactPhone', 'contactEmail', 'demoAccountName', 'demoAccountPassword'}
CONTACT = ('contactFirstName', 'contactLastName', 'contactPhone', 'contactEmail')
# Age-rating questions (2025 questionnaire). Anything Apple returns beyond these is reported, not changed.
RATING_LEVELS = ('alcoholTobaccoOrDrugUseOrReferences', 'contests', 'gamblingSimulated', 'gunsOrOtherWeapons', 'horrorOrFearThemes',
                 'matureOrSuggestiveThemes', 'medicalOrTreatmentInformation', 'profanityOrCrudeHumor', 'sexualContentGraphicAndNudity',
                 'sexualContentOrNudity', 'violenceCartoonOrFantasy', 'violenceRealistic', 'violenceRealisticProlongedGraphicOrSadistic')
RATING_FLAGS = ('advertising', 'ageAssurance', 'datingAndRelationships', 'gambling', 'healthOrWellnessTopics', 'lootBox',
                'messagingAndChat', 'parentalControls', 'sharedLocation', 'socialMedia', 'socialMediaAgeRestricted',
                'unrestrictedWebAccess', 'userGeneratedContent')
RATING_LEFT_ALONE = ('kidsAgeBand', 'ageRatingOverride', 'ageRatingOverrideV2', 'koreaAgeRatingOverride', 'seventeenPlus',
                     'developerAgeRatingInfoUrl', 'gracRatingClassificationNumber')
# The app's price and an in-app purchase's price use the same schedule shape under different names.
PRICE_KINDS = {
    'app': {'schedule': '/v1/apps/{id}/appPriceSchedule', 'base': '/v1/appPriceSchedules/{sid}/baseTerritory',
            'manual': '/v1/appPriceSchedules/{sid}/manualPrices', 'include': 'appPricePoint,territory', 'point': 'appPricePoints',
            'points': '/v1/apps/{id}/appPricePoints', 'post': '/v1/appPriceSchedules', 'type': 'appPriceSchedules',
            'owner': ('app', 'apps'), 'price_type': 'appPrices', 'price_owner': None},
    'iap': {'schedule': '/v2/inAppPurchases/{id}/iapPriceSchedule', 'base': '/v1/inAppPurchasePriceSchedules/{sid}/baseTerritory',
            'manual': '/v1/inAppPurchasePriceSchedules/{sid}/manualPrices', 'include': 'inAppPurchasePricePoint,territory',
            'point': 'inAppPurchasePricePoints', 'points': '/v2/inAppPurchases/{id}/pricePoints', 'post': '/v1/inAppPurchasePriceSchedules',
            'type': 'inAppPurchasePriceSchedules', 'owner': ('inAppPurchase', 'inAppPurchases'), 'price_type': 'inAppPurchasePrices',
            'price_owner': 'inAppPurchaseV2'},
}


class AscError(Exception):
    """An App Store Connect call failed; the message carries Apple's own error text."""

    def __init__(self, message: str, status: int = 0):
        super().__init__(message)
        self.status = status


class ConfigError(Exception):
    """appstore.json or the listing file is wrong; nothing was sent to Apple."""


# ---------- auth ----------

def _b64(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b'=').decode()


def der_to_raw(der: bytes) -> bytes:
    """openssl writes ECDSA signatures as DER SEQUENCE{r, s}; a JWT carries r||s, 32 bytes each."""
    if der[0] != 0x30:
        raise AscError('openssl returned an unexpected signature format')
    i = 2 if der[1] < 0x80 else 2 + (der[1] & 0x7F)
    out = b''
    for _ in range(2):
        n = der[i + 1]
        out += der[i + 2:i + 2 + n].lstrip(b'\0').rjust(32, b'\0')
        i += 2 + n
    return out


def _openssl() -> str:
    for path in ('/opt/homebrew/opt/openssl@3/bin/openssl', '/usr/local/opt/openssl@3/bin/openssl'):
        if os.access(path, os.X_OK):
            return path
    return 'openssl'


def make_token(issuer: str, key_id: str, key_pem: str) -> str:
    """An ES256 API token valid for ~18 minutes. The key goes to openssl through a private temp file that is deleted at once."""
    now = int(time.time())
    head = _b64(json.dumps({'alg': 'ES256', 'kid': key_id, 'typ': 'JWT'}).encode())
    body = _b64(json.dumps({'iss': issuer, 'iat': now, 'exp': now + 1100, 'aud': 'appstoreconnect-v1'}).encode())
    with tempfile.TemporaryDirectory() as tmp:
        key_file = Path(tmp) / 'key.pem'
        fd = os.open(key_file, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        os.write(fd, key_pem.encode())
        os.close(fd)
        res = subprocess.run([_openssl(), 'dgst', '-sha256', '-sign', str(key_file)], input=f'{head}.{body}'.encode(),
                             capture_output=True)
    if res.returncode != 0:
        raise AscError(f'openssl could not sign the API token: {res.stderr.decode(errors="replace").strip()[:200]}')
    return f'{head}.{body}.{_b64(der_to_raw(res.stdout))}'


def token_from_env():
    """Reads the three Codemagic variables (group "appstore"); returns a function that makes a fresh token."""
    names = ('APP_STORE_CONNECT_ISSUER_ID', 'APP_STORE_CONNECT_KEY_IDENTIFIER', 'APP_STORE_CONNECT_PRIVATE_KEY')
    missing = [n for n in names if not os.environ.get(n)]
    if missing:
        raise ConfigError(f'missing environment variables: {", ".join(missing)} (Codemagic group "appstore")')
    issuer, key_id, pem = (os.environ[n] for n in names)
    if '\\n' in pem and '\n' not in pem.strip():
        pem = pem.replace('\\n', '\n')
    pem = pem.strip() + '\n'
    return lambda: make_token(issuer, key_id, pem)


# ---------- HTTP ----------

def _apple_errors(text: str) -> str:
    try:
        errs = json.loads(text).get('errors', [])
        return '; '.join(f"{e.get('title', '')}: {e.get('detail', '')}".strip(': ') for e in errs) or text[:300]
    except ValueError:
        return text[:300]


class Api:
    """JSON:API calls to App Store Connect. A read-only instance refuses every write, so `check` cannot change anything."""

    def __init__(self, token_fn, read_only: bool, base: str = API_BASE):
        self.token_fn, self.read_only, self.base = token_fn, read_only, base.rstrip('/')
        self._token, self._token_until = '', 0.0
        self.writes = 0

    def _auth(self) -> str:
        if time.time() > self._token_until:
            self._token, self._token_until = self.token_fn(), time.time() + 900
        return self._token

    def call(self, method: str, path: str, body: dict | None = None, params: dict | None = None) -> dict:
        if method != 'GET':
            if self.read_only:
                raise AscError(f'refusing {method} {path}: this is a read-only check')
            self.writes += 1
        url = path if path.startswith('http') else self.base + path
        if params:
            url += ('&' if '?' in url else '?') + urllib.parse.urlencode(params, safe='[],.')
        data = json.dumps(body).encode() if body is not None else None
        for attempt in range(4):
            req = urllib.request.Request(url, data=data, method=method,
                                         headers={'Authorization': f'Bearer {self._auth()}', 'Content-Type': 'application/json'})
            try:
                with urllib.request.urlopen(req, timeout=90) as resp:
                    raw = resp.read()
                    return json.loads(raw) if raw else {}
            except urllib.error.HTTPError as err:
                text = err.read().decode('utf-8', 'replace')
                if err.code in (429, 500, 502, 503, 504) and attempt < 3:
                    time.sleep(3 * (attempt + 1))
                    continue
                raise AscError(f'{method} {path}: HTTP {err.code}: {_apple_errors(text)}', err.code) from None
            except urllib.error.URLError as err:
                if attempt < 3:
                    time.sleep(3 * (attempt + 1))
                    continue
                raise AscError(f'{method} {path}: {err.reason}') from None
        raise AscError(f'{method} {path}: gave up after retries')

    def get(self, path: str, **params) -> dict:
        return self.call('GET', path, params=params or None)

    def one(self, path: str, **params) -> dict | None:
        """A to-one relationship: the object, or None when Apple has none yet (null data or 404)."""
        try:
            return self.get(path, **params).get('data')
        except AscError as err:
            if err.status == 404:
                return None
            raise

    def many(self, path: str, **params) -> tuple[list, list]:
        """A to-many relationship or collection, all pages: (data, included). Apple's default page size; `next` links do the rest."""
        resp, data, included = self.get(path, **params), [], []
        while True:
            data += resp.get('data') or []
            included += resp.get('included') or []
            nxt = (resp.get('links') or {}).get('next')
            if not nxt:
                return data, included
            resp = self.call('GET', nxt)

    def many_or_none(self, path: str, **params) -> tuple[list, list] | None:
        """Like many, but None on 404: a new app's price schedule is a stand-in (id = the app's id) whose children 404."""
        try:
            return self.many(path, **params)
        except AscError as err:
            if err.status == 404:
                return None
            raise

    def post(self, path: str, body: dict) -> dict:
        return self.call('POST', path, body).get('data') or {}

    def patch(self, path: str, body: dict) -> dict:
        return self.call('PATCH', path, body).get('data') or {}

    def delete(self, path: str, body: dict | None = None) -> None:
        self.call('DELETE', path, body)

    def upload(self, operations: list, payload: bytes) -> None:
        """Apple's upload operations: plain PUTs of byte ranges to pre-signed URLs (no API token)."""
        for op in operations:
            chunk = payload[op['offset']:op['offset'] + op['length']]
            headers = {h['name']: h['value'] for h in op.get('requestHeaders') or []}
            req = urllib.request.Request(op['url'], data=chunk, method=op.get('method', 'PUT'), headers=headers)
            with urllib.request.urlopen(req, timeout=180) as resp:
                resp.read()


def rel(kind: str, oid: str) -> dict:
    return {'data': {'type': kind, 'id': oid}}


def body(kind: str, attrs: dict | None = None, rels: dict | None = None, oid: str | None = None) -> dict:
    data: dict = {'type': kind}
    if oid:
        data['id'] = oid
    if attrs:
        data['attributes'] = attrs
    if rels:
        data['relationships'] = rels
    return {'data': data}


# ---------- config ----------

FIELD_RE = re.compile(r'<!--\s*field:(\w+)\s+max:(\d+)\s*-->\s*```text\n(.*?)\n```', re.S)


def read_listing(path: Path) -> dict:
    """The listing file's marked code blocks (<!-- field:as_name max:30 -->), each checked against its limit."""
    if not path.exists():
        raise ConfigError(f'listing file not found: {path}')
    fields = {}
    for name, limit, text in FIELD_RE.findall(path.read_text(encoding='utf-8')):
        if len(text) > int(limit):
            raise ConfigError(f'{path.name}: {name} is {len(text)} characters, the limit is {limit}')
        fields[name] = text
    return fields


@dataclass
class Store:
    dir: Path
    cfg: dict
    text: dict

    @classmethod
    def load(cls, store_dir: str) -> Store:
        d = Path(store_dir).resolve()
        cfg_path = d / 'appstore.json'
        if not cfg_path.exists():
            raise ConfigError(f'no appstore.json in {d}')
        cfg = json.loads(cfg_path.read_text(encoding='utf-8'))
        for key in ('bundle_id', 'locale', 'listing'):
            if not cfg.get(key):
                raise ConfigError(f'appstore.json: "{key}" is required')
        store = cls(d, cfg, read_listing(d / cfg['listing']))
        for folder in (cfg.get('screenshots') or {}).values():
            if not sorted((d / folder).glob('*.png')):
                raise ConfigError(f'no .png screenshots in {d / folder}')
        return store

    def t(self, field: str) -> str:
        if field not in self.text:
            raise ConfigError(f'{self.cfg["listing"]}: no field "{field}"')
        return self.text[field]

    def files(self, folder: str) -> list[tuple[str, bytes, str]]:
        return [(p.name, p.read_bytes(), hashlib.md5(p.read_bytes()).hexdigest()) for p in sorted((self.dir / folder).glob('*.png'))]


# ---------- report ----------

def _norm(v):
    if v is None:
        return ''
    if isinstance(v, str):
        return v.replace('\r\n', '\n').strip()
    return v


def same(have, want, strict: bool = False) -> bool:
    if strict and have is None and want is not None:
        return False   # an unanswered question, even when the wanted answer is "No"
    if isinstance(want, bool) or isinstance(have, bool):
        return bool(have) == bool(want)
    return _norm(have) == _norm(want)


def show(key: str, value) -> str:
    if key in PRIVATE:
        return 'set' if value else 'empty'
    if value is None or value == '':
        return '—'
    s = str(value)
    flat = s.replace('\n', ' ⏎ ')
    return flat if len(flat) <= 70 else f'{flat[:60]}… ({len(s)} chars)'


class Report:
    PROBLEMS = {'differs', 'missing', 'error'}

    def __init__(self):
        self.rows: list[tuple[str, str, str, str, str]] = []
        self.state: dict = {}

    def add(self, section: str, item: str, status: str, have: str = '', want: str = ''):
        self.rows.append((section, item, status, have, want))

    def problems(self) -> int:
        return sum(1 for r in self.rows if r[2] in self.PROBLEMS)

    def markdown(self, title: str) -> str:
        counts: dict = {}
        for r in self.rows:
            counts[r[2]] = counts.get(r[2], 0) + 1
        lines = [f'# {title}', '', ', '.join(f'{n} {s}' for s, n in sorted(counts.items())), '',
                 '| Section | Item | Status | In App Store Connect | Wanted |', '|---|---|---|---|---|']
        for section, item, status, have, want in self.rows:
            cells = [section, item, f'**{status}**' if status in self.PROBLEMS else status, have, want]
            lines.append('| ' + ' | '.join(c.replace('|', '\\|') for c in cells) + ' |')
        return '\n'.join(lines) + '\n'


def redact(obj):
    if isinstance(obj, dict):
        return {k: (show(k, v) if k in PRIVATE else redact(v)) for k, v in obj.items() if k not in ('links',)}
    if isinstance(obj, list):
        return [redact(v) for v in obj]
    return obj


# ---------- sync ----------

class Sync:
    def __init__(self, api: Api, store: Store, apply: bool, submit_beta: bool = False):
        self.api, self.s, self.cfg, self.apply, self.submit_beta = api, store, store.cfg, apply, submit_beta
        self.rep = Report()
        self.app: dict = {}
        self.version: dict | None = None
        self.ship_build: dict | None = None   # the build the version page ships; TestFlight tests the same one
        self.ship_missing = ''                # why the version page has no build to ship; then TestFlight sends none either
        self.loc = store.cfg['locale']

    # -- helpers --
    def attrs(self, section: str, obj: dict | None, wanted: dict, path: str | None, kind: str, create=None,
              strict: bool = False, also: dict | None = None) -> dict | None:
        """Compares obj's attributes with `wanted`; in apply mode PATCHes the differences (plus `also`, unreported), or creates obj."""
        wanted = {k: v for k, v in wanted.items() if v is not None}
        if obj is None:
            if not self.apply or create is None:
                self.rep.add(section, '(not created yet)', 'missing', '', ', '.join(wanted) or 'record')
                return None
            obj = create({k: (None if v == '' else v) for k, v in wanted.items()})
            self.rep.add(section, '(record)', 'created', '', ', '.join(wanted))
            return obj
        have = dict(obj.get('attributes') or {})   # a copy, so fixed rows show what was there before
        diff = {k: v for k, v in wanted.items() if not same(have.get(k), v, strict)}
        if diff and self.apply:
            self.api.patch(path or f'/v1/{kind}/{obj["id"]}',
                           body(kind, {**{k: (None if v == '' else v) for k, v in diff.items()}, **(also or {})}, oid=obj['id']))
            obj.setdefault('attributes', {}).update({**diff, **(also or {})})   # later sections read this object (e.g. the renamed version)
        for k, v in wanted.items():
            status = ('fixed' if self.apply else 'differs') if k in diff else 'ok'
            self.rep.add(section, k, status, show(k, have.get(k)), show(k, v) if k in diff else '')
        return obj

    def localized(self, items: list) -> dict | None:
        return next((x for x in items if (x.get('attributes') or {}).get('locale') == self.loc), None)

    def section(self, name: str, fn) -> None:
        try:
            fn()
        except (AscError, ConfigError) as err:
            self.rep.add(name, '(stopped)', 'error', str(err)[:300])
        except Exception as err:  # pragma: no cover - a bug in this script; keep the other sections running
            self.rep.add(name, '(stopped)', 'error', f'{type(err).__name__}: {err}')
            traceback.print_exc()

    def latest_build(self, version: str) -> dict | None:
        builds, _ = self.api.many('/v1/builds', **{'filter[app]': self.app['id'], 'filter[preReleaseVersion.version]': version,
                                                   'sort': '-uploadedDate', 'limit': 20})
        valid = [b for b in builds if b['attributes'].get('processingState') == 'VALID' and not b['attributes'].get('expired')]
        return valid[0] if valid else None

    # -- sections --
    def run(self) -> Report:
        cfg = self.cfg
        apps, _ = self.api.many('/v1/apps', **{'filter[bundleId]': cfg['bundle_id']})
        apps = [a for a in apps if a['attributes'].get('bundleId') == cfg['bundle_id']]
        if not apps:
            self.rep.add('App', 'app record', 'missing', '', f'{cfg["bundle_id"]}: create it by hand (+ New App); Apple has no API for it')
            return self.rep
        self.app = apps[0]
        if cfg.get('apple_id') and self.app['id'] != str(cfg['apple_id']):
            raise ConfigError(f'bundle ID {cfg["bundle_id"]} belongs to app {self.app["id"]}, not {cfg["apple_id"]}')
        self.rep.state['app'] = redact(self.app)
        self.section('App Information', self.app_info)
        self.section('Version', self.version_page)
        self.section('Screenshots', self.screenshots)
        self.section('App Review', self.review)
        self.section('Pricing', self.pricing)
        for iap in cfg.get('iap') or []:
            self.section(f'Purchase {iap["product_id"]}', lambda iap=iap: self.purchase(iap))
        if cfg.get('testflight'):
            self.section('TestFlight', self.testflight)
        self.rep.add('App Privacy', 'Data Not Collected', 'manual', '', 'not in Apple\'s API: set it on the App Privacy page')
        self.rep.add('Submit', 'Add for Review → Submit', 'manual', '', 'your click, after the TestFlight check')
        return self.rep

    def app_info(self):
        info_cfg = self.cfg.get('app_info') or {}
        S = 'App Information'
        if 'content_rights' in info_cfg:
            self.attrs(S, self.app, {'contentRightsDeclaration': info_cfg['content_rights']}, None, 'apps')
        infos, _ = self.api.many(f'/v1/apps/{self.app["id"]}/appInfos')
        editable = [i for i in infos if (i['attributes'].get('state') or i['attributes'].get('appStoreState')) not in LIVE_INFO]
        info = (editable or infos)[-1]
        self.rep.state['appInfo'] = redact(info)
        if info_cfg.get('primary_category'):
            cat = self.api.one(f'/v1/appInfos/{info["id"]}/primaryCategory')
            have = cat['id'] if cat else None
            want = info_cfg['primary_category']
            if have == want:
                self.rep.add(S, 'primary category', 'ok', have)
            else:
                if self.apply:
                    self.api.patch(f'/v1/appInfos/{info["id"]}',
                                   body('appInfos', rels={'primaryCategory': rel('appCategories', want)}, oid=info['id']))
                self.rep.add(S, 'primary category', 'fixed' if self.apply else 'differs', show('', have), want)
        locs, _ = self.api.many(f'/v1/appInfos/{info["id"]}/appInfoLocalizations')
        wanted = {'name': self.s.text.get('as_name'), 'subtitle': self.s.text.get('as_subtitle'),
                  'privacyPolicyUrl': info_cfg.get('privacy_policy_url')}
        self.attrs(f'{S} ({self.loc})', self.localized(locs), wanted, None, 'appInfoLocalizations',
                   create=lambda a: self.api.post('/v1/appInfoLocalizations',
                                                  body('appInfoLocalizations', {'locale': self.loc, **a},
                                                       {'appInfo': rel('appInfos', info['id'])})))
        changed = 'age_rating' in info_cfg and self.age_rating(info, info_cfg['age_rating'])
        if info['attributes'].get('appStoreAgeRating'):
            self.rep.add('Age Rating', 'shown on the store', 'info', info['attributes']['appStoreAgeRating'],
                         'read before this run changed the answers; the next check shows the new rating' if changed else '')

    def age_rating(self, info: dict, answers: dict) -> bool:
        """True when this run changed any answer."""
        S = 'Age Rating'
        decl = self.api.one(f'/v1/appInfos/{info["id"]}/ageRatingDeclaration')
        if decl is None:
            self.rep.add(S, '(questionnaire)', 'missing')
            return False
        self.rep.state['ageRatingDeclaration'] = redact(decl)
        have = decl.get('attributes') or {}
        wanted = {k: answers.get(k, 'NONE') for k in RATING_LEVELS}
        wanted.update({k: bool(answers.get(k, False)) for k in RATING_FLAGS})
        unknown = set(answers) - set(wanted)
        if unknown:
            raise ConfigError(f'appstore.json age_rating: unknown question(s) {", ".join(sorted(unknown))}')
        for k in sorted(set(have) - set(wanted) - set(RATING_LEFT_ALONE)):
            self.rep.add(S, k, 'info', show(k, have[k]), 'not managed by this script')
        present = {k: v for k, v in wanted.items() if k in have}
        for k in sorted(set(wanted) - set(have)):
            self.rep.add(S, k, 'info', 'not in Apple\'s response', show(k, wanted[k]))
        changed = self.apply and any(not same(have.get(k), v, True) for k, v in present.items())
        self.attrs(S, decl, present, None, 'ageRatingDeclarations', strict=True)
        return changed

    def version_page(self):
        vcfg = self.cfg.get('version') or {}
        S = 'Version'
        versions, _ = self.api.many(f'/v1/apps/{self.app["id"]}/appStoreVersions', **{'filter[platform]': 'IOS'})
        editable = [v for v in versions
                    if {v['attributes'].get('appVersionState'), v['attributes'].get('appStoreState')} & EDITABLE]
        want_ver = vcfg.get('version')
        self.version = editable[0] if editable else None
        if self.version is None:
            if not self.apply or not want_ver:
                self.rep.add(S, 'editable version', 'missing', ', '.join(v['attributes'].get('versionString', '') for v in versions),
                             want_ver or '')
                return
            self.version = self.api.post('/v1/appStoreVersions', body('appStoreVersions', {'platform': 'IOS', 'versionString': want_ver},
                                                                      {'app': rel('apps', self.app['id'])}))
            self.rep.add(S, 'version', 'created', '', want_ver)
        self.rep.state['version'] = redact(self.version)
        state = self.version['attributes'].get('appVersionState') or self.version['attributes'].get('appStoreState')
        self.rep.add(S, 'state', 'info', state or '')
        self.attrs(S, self.version, {'versionString': want_ver, 'copyright': vcfg.get('copyright'),
                                     'releaseType': vcfg.get('release')}, None, 'appStoreVersions')
        locs, _ = self.api.many(f'/v1/appStoreVersions/{self.version["id"]}/appStoreVersionLocalizations')
        t = self.s.text
        wanted = {'description': t.get('as_description'), 'keywords': t.get('as_keywords'), 'promotionalText': t.get('as_promo'),
                  'supportUrl': vcfg.get('support_url'), 'marketingUrl': vcfg.get('marketing_url'), 'whatsNew': t.get('as_whats_new')}
        vid = self.version['id']
        self.attrs(f'{S} ({self.loc})', self.localized(locs), wanted, None, 'appStoreVersionLocalizations',
                   create=lambda a: self.api.post('/v1/appStoreVersionLocalizations',
                                                  body('appStoreVersionLocalizations', {'locale': self.loc, **a},
                                                       {'appStoreVersion': rel('appStoreVersions', vid)})))
        self.build(vcfg.get('build', 'newest-if-none'))

    def build(self, rule: str):
        S = 'Version'
        # apply renames the version before this runs, so check looks for builds of the version it is meant to become
        ver = (self.cfg.get('version') or {}).get('version') or self.version['attributes'].get('versionString')
        attached = self.api.one(f'/v1/appStoreVersions/{self.version["id"]}/build')
        newest = self.latest_build(ver)
        have = attached['attributes'].get('version') if attached else None
        if rule == 'newest-if-none':
            want = have or (newest['attributes']['version'] if newest else None)
            target = attached or newest
        elif rule == 'newest':
            want, target = (newest['attributes']['version'] if newest else None), newest
        else:
            target = next((b for b in self.api.many('/v1/builds', **{'filter[app]': self.app['id'], 'filter[version]': str(rule),
                                                                         'filter[preReleaseVersion.version]': ver})[0]), None)
            want = str(rule)
        if newest:
            self.rep.add(S, 'newest valid build', 'info', newest['attributes']['version'])
        if want is None or target is None:
            self.ship_missing = f'build {want} of {ver} is not valid yet' if want else f'no valid build for {ver} yet'
            self.rep.add(S, 'build', 'missing', show('', have), self.ship_missing)
            return
        self.ship_build = target
        if have == want:
            self.rep.add(S, 'build', 'ok', have)
            return
        if self.apply:
            self.api.patch(f'/v1/appStoreVersions/{self.version["id"]}/relationships/build', rel('builds', target['id']))
        self.rep.add(S, 'build', 'fixed' if self.apply else 'differs', show('', have), want)

    def screenshots(self):
        if self.version is None:
            raise AscError('no editable version to put screenshots on')
        locs, _ = self.api.many(f'/v1/appStoreVersions/{self.version["id"]}/appStoreVersionLocalizations')
        loc = self.localized(locs)
        if loc is None:
            raise AscError(f'the version has no {self.loc} localization yet')
        sets, _ = self.api.many(f'/v1/appStoreVersionLocalizations/{loc["id"]}/appScreenshotSets')
        by_type = {s['attributes']['screenshotDisplayType']: s for s in sets}
        self.rep.state['screenshotSets'] = {}
        for kind, folder in (self.cfg.get('screenshots') or {}).items():
            self.screenshot_set(loc, by_type.get(kind), kind, self.s.files(folder))
        for kind in sorted(set(by_type) - set(self.cfg.get('screenshots') or {})):
            shots, _ = self.api.many(f'/v1/appScreenshotSets/{by_type[kind]["id"]}/appScreenshots')
            self.rep.add('Screenshots', kind, 'info', f'{len(shots)} shots', 'not managed by appstore.json')
            self.rep.state['screenshotSets'][kind] = [redact(s['attributes']) for s in shots]

    def screenshot_set(self, loc: dict, sset: dict | None, kind: str, local: list):
        S = 'Screenshots'
        names = [n for n, _, _ in local]
        if sset is None:
            if not self.apply:
                self.rep.add(S, kind, 'missing', 'no screenshots', f'{len(local)}: {", ".join(names)}')
                return
            sset = self.api.post('/v1/appScreenshotSets', body('appScreenshotSets', {'screenshotDisplayType': kind},
                                                                {'appStoreVersionLocalization': rel('appStoreVersionLocalizations', loc['id'])}))
        remote, _ = self.api.many(f'/v1/appScreenshotSets/{sset["id"]}/appScreenshots')
        self.rep.state['screenshotSets'][kind] = [redact(s['attributes']) for s in remote]
        match = self._match(remote, local)
        in_order = [match.get(md5) for _, _, md5 in local]
        if all(in_order) and len(remote) == len(local) and [r['id'] for r in remote] == in_order:
            self.rep.add(S, kind, 'ok', f'{len(remote)} shots, same files, same order')
            return
        if not self.apply:
            differ = sum(1 for x in in_order if not x)
            self.rep.add(S, kind, 'differs', f'{len(remote)} shots', f'{len(local)} shots; {differ} not uploaded yet, or a different order')
            return
        keep = set(filter(None, in_order))
        for shot in remote:
            if shot['id'] not in keep:
                self.api.delete(f'/v1/appScreenshots/{shot["id"]}')
        ids = []
        for (name, data, md5), have in zip(local, in_order):
            ids.append(have or self._upload('appScreenshots', 'appScreenshotSet', 'appScreenshotSets', sset['id'], name, data, md5))
        self.api.patch(f'/v1/appScreenshotSets/{sset["id"]}/relationships/appScreenshots',
                       {'data': [{'type': 'appScreenshots', 'id': i} for i in ids]})
        self.rep.add(S, kind, 'fixed', f'{len(remote)} shots', f'{len(local)} shots in order')

    @staticmethod
    def _match(remote: list, local: list) -> dict:
        """Local md5 → remote id. Apple keeps the checksum we send; a browser upload may only keep the file name and size."""
        out, used = {}, set()
        for name, data, md5 in local:
            for shot in remote:
                a = shot.get('attributes') or {}
                if shot['id'] in used:
                    continue
                if a.get('sourceFileChecksum') == md5 or (a.get('fileName') == name and a.get('fileSize') == len(data)):
                    out[md5] = shot['id']
                    used.add(shot['id'])
                    break
        return out

    def _upload(self, kind: str, parent_rel: str, parent_kind: str, parent_id: str, name: str, data: bytes, md5: str) -> str:
        made = self.api.post(f'/v1/{kind}', body(kind, {'fileName': name, 'fileSize': len(data)}, {parent_rel: rel(parent_kind, parent_id)}))
        self.api.upload(made['attributes']['uploadOperations'], data)
        self.api.patch(f'/v1/{kind}/{made["id"]}', body(kind, {'uploaded': True, 'sourceFileChecksum': md5}, oid=made['id']))
        return made['id']

    def contact_source(self) -> dict:
        """Contact details copied from another of the developer's apps, so they never need to be written into this repo."""
        src = (self.cfg.get('review') or {}).get('contact_from_bundle_id')
        if not src:
            return {}
        apps, _ = self.api.many('/v1/apps', **{'filter[bundleId]': src})
        apps = [a for a in apps if a['attributes'].get('bundleId') == src]
        if not apps:
            raise ConfigError(f'review.contact_from_bundle_id: no app {src}')
        versions, _ = self.api.many(f'/v1/apps/{apps[0]["id"]}/appStoreVersions', **{'filter[platform]': 'IOS'})
        for v in versions:
            detail = self.api.one(f'/v1/appStoreVersions/{v["id"]}/appStoreReviewDetail')
            attrs = (detail or {}).get('attributes') or {}
            if all(attrs.get(k) for k in CONTACT):
                return {k: attrs[k] for k in CONTACT}
        raise ConfigError(f'review.contact_from_bundle_id: {src} has no complete review contact')

    def _contact_rows(self, section: str, obj: dict | None, path: str, kind: str, before: dict | None = None, src: dict | None = None):
        """`before`: the attributes as read; `src`: the contact, if the caller already fetched it (and maybe sent it with attrs)."""
        have = before if before is not None else (obj or {}).get('attributes') or {}
        if all(have.get(k) for k in CONTACT):
            self.rep.add(section, 'contact details', 'ok', 'set')
            return
        if not self.apply:
            self.rep.add(section, 'contact details', 'missing', 'empty', 'copied from review.contact_from_bundle_id on apply')
            return
        src = self.contact_source() if src is None else src
        if not src:
            self.rep.add(section, 'contact details', 'missing', 'empty', 'fill in by hand, or set review.contact_from_bundle_id')
            return
        if not all(((obj or {}).get('attributes') or {}).get(k) for k in CONTACT):   # not sent yet with the other attributes
            self.api.patch(path, body(kind, src, oid=obj['id']))
        self.rep.add(section, 'contact details', 'fixed', 'empty', 'set')

    def review(self):
        if self.version is None:
            raise AscError('no editable version')
        rcfg = self.cfg.get('review') or {}
        S = 'App Review'
        detail = self.api.one(f'/v1/appStoreVersions/{self.version["id"]}/appStoreReviewDetail')
        wanted = {'notes': self.s.text.get('as_review_notes'), 'demoAccountRequired': bool(rcfg.get('sign_in_required', False))}
        vid = self.version['id']
        detail = self.attrs(S, detail, wanted, None, 'appStoreReviewDetails',
                            create=lambda a: self.api.post('/v1/appStoreReviewDetails',
                                                           body('appStoreReviewDetails', a, {'appStoreVersion': rel('appStoreVersions', vid)})))
        if detail is not None:
            self._contact_rows(S, detail, f'/v1/appStoreReviewDetails/{detail["id"]}', 'appStoreReviewDetails')

    # -- pricing --
    @staticmethod
    def _price(v) -> Decimal | None:
        try:
            return Decimal(str(v))
        except (InvalidOperation, TypeError):
            return None

    def _plan(self, cfg: dict, what: str) -> list:
        """The wanted price schedule as of today: [(None, price now), (start, later price), …]. appstore.json gives "price": "39.90",
        or "prices": [{"price": "69.90"}, {"price": "99.90", "start": "2027-02-01"}] for a planned change."""
        entries = cfg.get('prices') or [{'price': cfg.get('price', '0')}]
        today = dt.date.today().isoformat()
        now, later = None, []
        for e in sorted(entries, key=lambda e: e.get('start') or ''):
            price, start = self._price(e.get('price')), e.get('start') or None
            if price is None:
                raise ConfigError(f'{what}: price {e.get("price")!r} is not a number')
            if start is not None:
                try:
                    dt.date.fromisoformat(start)
                except ValueError:
                    raise ConfigError(f'{what}: start {start!r} is not a YYYY-MM-DD date') from None
            if start is None or start <= today:
                now = price
            else:
                later.append((start, price))
        if now is None:
            raise ConfigError(f'{what}: no price in effect today (give the first entry no "start")')
        return [(None, now)] + later

    def _have_plan(self, prices: list, included: list, point_kind: str, territory: str) -> list:
        """Apple's manual prices for the base territory, in the same shape as _plan (past entries dropped)."""
        points = {i['id']: i for i in included if i['type'] == point_kind}
        today = dt.date.today().isoformat()
        now, later = None, []
        for p in prices:
            a = p.get('attributes') or {}
            r = p.get('relationships') or {}
            terr = ((r.get('territory') or {}).get('data') or {}).get('id')
            if (terr and terr != territory) or (a.get('endDate') and a['endDate'] <= today):
                continue
            pp = ((r.get(point_kind[:-1]) or {}).get('data') or {}).get('id')
            price = self._price(points[pp]['attributes'].get('customerPrice')) if pp in points else None
            start = a.get('startDate') or ''
            if start <= today:
                if now is None or start >= now[0]:
                    now = (start, price)
            else:
                later.append((start, price))
        if now is None and not later:
            return []
        return [(None, now[1] if now else None)] + sorted(later)

    @staticmethod
    def _show_plan(plan: list) -> str:
        if not plan:
            return '—'
        return ' → '.join(str(p) if s is None else f'{p} from {s}' for s, p in plan)

    def _points(self, path: str, territory: str, wanted: list) -> dict:
        """Apple's price point id for each wanted price; a price Apple doesn't offer stops here, naming the nearest ones."""
        points, _ = self.api.many(path, **{'filter[territory]': territory, 'limit': 200})
        by_price = {}
        for p in points:
            v = self._price(p['attributes'].get('customerPrice'))
            if v is not None:
                by_price.setdefault(v, p['id'])
        missing = [w for w in wanted if w not in by_price]
        if missing:
            near = []
            for w in missing:
                below = max((v for v in by_price if v < w), default=None)
                above = min((v for v in by_price if v > w), default=None)
                near.append(f'{w} (nearest: {", ".join(str(x) for x in (below, above) if x is not None)})')
            raise ConfigError(f'Apple has no such price point in {territory}: {"; ".join(near)}')
        return {w: by_price[w] for w in wanted}

    def _post_schedule(self, k: dict, oid: str, base: str, plan: list, points: dict):
        """One POST replaces the whole schedule: the price now (no start) and each planned change, every entry ending where the next starts."""
        items = []
        for i, (start, price) in enumerate(plan):
            rels = {k['point'][:-1]: rel(k['point'], points[price])}
            if k['price_owner']:
                rels[k['price_owner']] = rel(k['owner'][1], oid)
            items.append({'type': k['price_type'], 'id': f'${{price{i}}}',
                          'attributes': {'startDate': start, 'endDate': plan[i + 1][0] if i + 1 < len(plan) else None},
                          'relationships': rels})
        self.api.post(k['post'], {
            'data': {'type': k['type'], 'relationships': {
                k['owner'][0]: rel(k['owner'][1], oid), 'baseTerritory': rel('territories', base),
                'manualPrices': {'data': [{'type': i['type'], 'id': i['id']} for i in items]}}},
            'included': items})

    def price_schedule(self, S: str, kind: str, oid: str, cfg: dict):
        """Compares (and in apply mode sets) the price schedule of the app or of one in-app purchase in its base territory."""
        k = PRICE_KINDS[kind]
        base = cfg.get('base_territory', 'USA')
        label = 'price' if kind == 'app' else f'price ({base})'
        want = self._plan(cfg, f'{S} price')
        sched = self.api.one(k['schedule'].format(id=oid))
        have: list = []
        manual = self.api.many_or_none(k['manual'].format(sid=sched['id']), include=k['include']) if sched else None
        if manual is not None:
            terr = self.api.one(k['base'].format(sid=sched['id']))
            have = self._have_plan(*manual, k['point'], (terr or {}).get('id') or base)
        if have == want:
            self.rep.add(S, label, 'ok', self._show_plan(have))
            return
        points = self._points(k['points'].format(id=oid), base, [p for _, p in want])
        if not self.apply:
            self.rep.add(S, label, 'differs' if have else 'missing', self._show_plan(have), self._show_plan(want))
            return
        try:
            self._post_schedule(k, oid, base, want, points)
        except AscError as err:
            if len(want) == 1:
                raise
            # Keep at least today's price (a purchase without one can't be submitted); the planned change is then set by hand.
            self._post_schedule(k, oid, base, want[:1], points)
            self.rep.add(S, label, 'fixed', self._show_plan(have), self._show_plan(want[:1]))
            self.rep.add(S, 'planned price change', 'error', str(err)[:300], f'{self._show_plan(want[1:])}: set it by hand')
            return
        self.rep.add(S, label, 'fixed', self._show_plan(have), self._show_plan(want))

    def pricing(self):
        pcfg = self.cfg.get('pricing')
        if not pcfg:
            return
        self.price_schedule('Pricing', 'app', self.app['id'], pcfg)
        self.availability(self.app['id'], set(pcfg.get('territories') or []))

    def availability(self, app_id: str, want: set):
        S = 'Pricing'
        if not want:
            return
        avail = self.api.one(f'/v1/apps/{app_id}/appAvailabilityV2')
        found = self.api.many_or_none(f'/v2/appAvailabilities/{avail["id"]}/territoryAvailabilities', include='territory') if avail else None
        if found is None:
            if not self.apply:
                self.rep.add(S, 'countries', 'missing', 'not set', ', '.join(sorted(want)))
                return
            terrs, _ = self.api.many('/v1/territories', limit=200)
            items = [{'type': 'territoryAvailabilities', 'id': f'${{{t["id"]}}}', 'attributes': {'available': t['id'] in want},
                      'relationships': {'territory': rel('territories', t['id'])}} for t in terrs]
            self.api.post('/v2/appAvailabilities', {
                'data': {'type': 'appAvailabilities', 'attributes': {'availableInNewTerritories': False},
                         'relationships': {'app': rel('apps', app_id),
                                           'territoryAvailabilities': {'data': [{'type': i['type'], 'id': i['id']} for i in items]}}},
                'included': items})
            self.rep.add(S, 'countries', 'created', '', ', '.join(sorted(want)))
            return
        tas, _ = found
        terr_of = {ta['id']: ((ta.get('relationships') or {}).get('territory') or {}).get('data', {}).get('id') for ta in tas}
        have = {terr_of[ta['id']] for ta in tas if (ta.get('attributes') or {}).get('available')}
        if have == want:
            self.rep.add(S, 'countries', 'ok', ', '.join(sorted(have)))
            return
        if self.apply:
            for ta in tas:
                should = terr_of[ta['id']] in want
                if bool((ta.get('attributes') or {}).get('available')) != should:
                    self.api.patch(f'/v1/territoryAvailabilities/{ta["id"]}', body('territoryAvailabilities', {'available': should}, oid=ta['id']))
        listed = ', '.join(sorted(have)) if len(have) <= 10 else f'{len(have)} countries'
        self.rep.add(S, 'countries', 'fixed' if self.apply else 'differs', listed, ', '.join(sorted(want)))

    # -- in-app purchase --
    def purchase(self, icfg: dict):
        S = f'Purchase {icfg["product_id"]}'
        found, _ = self.api.many(f'/v1/apps/{self.app["id"]}/inAppPurchasesV2', **{'filter[productId]': icfg['product_id']})
        iap = next((i for i in found if i['attributes'].get('productId') == icfg['product_id']), None)
        t = self.s.t
        wanted = {'name': icfg.get('reference_name'), 'productId': icfg['product_id'], 'inAppPurchaseType': icfg.get('type', 'NON_CONSUMABLE'),
                  'familySharable': bool(icfg.get('family_sharing', False)), 'reviewNote': t(icfg['review_note_field'])}
        if iap is not None:
            self.rep.add(S, 'state', 'info', iap['attributes'].get('state', ''))
            fixed = {k: v for k, v in wanted.items() if k not in ('productId', 'inAppPurchaseType')}
            if iap['attributes'].get('inAppPurchaseType') != wanted['inAppPurchaseType']:
                self.rep.add(S, 'inAppPurchaseType', 'differs', iap['attributes'].get('inAppPurchaseType', ''), wanted['inAppPurchaseType'])
            self.attrs(S, iap, fixed, f'/v2/inAppPurchases/{iap["id"]}', 'inAppPurchases')
        else:
            iap = self.attrs(S, None, wanted, None, 'inAppPurchases',
                             create=lambda a: self.api.post('/v2/inAppPurchases', body('inAppPurchases', a, {'app': rel('apps', self.app['id'])})))
            if iap is None:
                return
        self.rep.state.setdefault('iap', {})[icfg['product_id']] = redact(iap)
        iid = iap['id']
        locs, _ = self.api.many(f'/v2/inAppPurchases/{iid}/inAppPurchaseLocalizations')
        self.attrs(f'{S} ({self.loc})', self.localized(locs), {'name': t(icfg['name_field']), 'description': t(icfg['description_field'])},
                   None, 'inAppPurchaseLocalizations',
                   create=lambda a: self.api.post('/v1/inAppPurchaseLocalizations',
                                                  body('inAppPurchaseLocalizations', {'locale': self.loc, **a},
                                                       {'inAppPurchaseV2': rel('inAppPurchases', iid)})))
        self.price_schedule(S, 'iap', iid, icfg)
        self.purchase_countries(S, iid, set(icfg.get('territories') or []))
        if icfg.get('review_screenshot'):
            self.purchase_screenshot(S, iid, self.s.dir / icfg['review_screenshot'])

    def purchase_countries(self, S: str, iid: str, want: set):
        if not want:
            return
        avail = self.api.one(f'/v2/inAppPurchases/{iid}/inAppPurchaseAvailability')
        have = None
        found = self.api.many_or_none(f'/v1/inAppPurchaseAvailabilities/{avail["id"]}/availableTerritories') if avail else None
        if found is not None:
            have = {x['id'] for x in found[0]}
        if have == want:
            self.rep.add(S, 'countries', 'ok', ', '.join(sorted(have)))
            return
        if self.apply:
            self.api.post('/v1/inAppPurchaseAvailabilities', {
                'data': {'type': 'inAppPurchaseAvailabilities', 'attributes': {'availableInNewTerritories': False},
                         'relationships': {'inAppPurchase': rel('inAppPurchases', iid),
                                           'availableTerritories': {'data': [{'type': 'territories', 'id': x} for x in sorted(want)]}}}})
        listed = '—' if have is None else (', '.join(sorted(have)) if len(have) <= 10 else f'{len(have)} countries')
        self.rep.add(S, 'countries', 'fixed' if self.apply else ('missing' if have is None else 'differs'), listed, ', '.join(sorted(want)))

    def purchase_screenshot(self, S: str, iid: str, path: Path):
        if not path.exists():
            raise ConfigError(f'review screenshot not found: {path}')
        data = path.read_bytes()
        md5 = hashlib.md5(data).hexdigest()
        shot = self.api.one(f'/v2/inAppPurchases/{iid}/appStoreReviewScreenshot')
        if shot and self._match([shot], [(path.name, data, md5)]):
            self.rep.add(S, 'review screenshot', 'ok', 'same file')
            return
        if self.apply:
            if shot:
                self.api.delete(f'/v1/inAppPurchaseAppStoreReviewScreenshots/{shot["id"]}')
            self._upload('inAppPurchaseAppStoreReviewScreenshots', 'inAppPurchaseV2', 'inAppPurchases', iid, path.name, data, md5)
        have = (shot.get('attributes') or {}).get('fileName', 'another file') if shot else '—'
        self.rep.add(S, 'review screenshot', 'fixed' if self.apply else ('missing' if not shot else 'differs'), have, path.name)

    # -- TestFlight --
    def testflight(self):
        tcfg = self.cfg['testflight']
        S = 'TestFlight'
        app_id = self.app['id']
        locs, _ = self.api.many(f'/v1/apps/{app_id}/betaAppLocalizations')
        self.attrs(f'{S} information ({self.loc})', self.localized(locs),
                   {'description': self.s.text.get('tf_description'), 'feedbackEmail': tcfg.get('feedback_email'),
                    'marketingUrl': tcfg.get('marketing_url'), 'privacyPolicyUrl': tcfg.get('privacy_policy_url')}, None, 'betaAppLocalizations',
                   create=lambda a: self.api.post('/v1/betaAppLocalizations',
                                                  body('betaAppLocalizations', {'locale': self.loc, **a}, {'app': rel('apps', app_id)})))
        detail = self.api.one(f'/v1/apps/{app_id}/betaAppReviewDetail')
        if detail is not None:
            # Apple (12.2026) refuses a betaAppReviewDetails PATCH without contactEmail and contactPhone, so every PATCH carries the contact.
            before = dict(detail.get('attributes') or {})
            filled = all(before.get(k) for k in CONTACT)
            contact = {k: before[k] for k in CONTACT} if filled else (self.contact_source() if self.apply else {})
            self.attrs(f'{S} review', detail, {'notes': self.s.text.get('as_review_notes'), 'demoAccountRequired': False},
                       None, 'betaAppReviewDetails', also=contact)
            self._contact_rows(f'{S} review', detail, f'/v1/betaAppReviewDetails/{detail["id"]}', 'betaAppReviewDetails', before, contact)
        groups, _ = self.api.many(f'/v1/apps/{app_id}/betaGroups')
        by_name = {g['attributes']['name']: g for g in groups}
        self.rep.state['betaGroups'] = [redact(g['attributes']) for g in groups]
        for g in tcfg.get('groups') or []:
            grp = by_name.get(g['name'])
            if grp is None:
                if self.apply:
                    attrs = {'name': g['name'], 'isInternalGroup': bool(g.get('internal'))}
                    if g.get('internal'):
                        attrs['hasAccessToAllBuilds'] = True
                    by_name[g['name']] = self.api.post('/v1/betaGroups', body('betaGroups', attrs, {'app': rel('apps', app_id)}))
                self.rep.add(S, f'group {g["name"]}', 'created' if self.apply else 'missing', '', 'internal' if g.get('internal') else 'external')
            else:
                self.rep.add(S, f'group {g["name"]}', 'ok', 'internal' if grp['attributes'].get('isInternalGroup') else 'external')
        ver = (self.cfg.get('version') or {}).get('version') or (self.version or {}).get('attributes', {}).get('versionString')
        build = self.ship_build or (None if self.ship_missing else self.latest_build(ver) if ver else None)
        if build is None:
            self.rep.add(S, 'build', 'missing', '', self.ship_missing or f'no valid build for {ver} yet')
            return
        num = build['attributes']['version']
        bl, _ = self.api.many(f'/v1/builds/{build["id"]}/betaBuildLocalizations')
        self.attrs(f'{S} build {num}', self.localized(bl), {'whatsNew': self.s.text.get('tf_what_to_test')}, None, 'betaBuildLocalizations',
                   create=lambda a: self.api.post('/v1/betaBuildLocalizations',
                                                  body('betaBuildLocalizations', {'locale': self.loc, **a}, {'build': rel('builds', build['id'])})))
        target = by_name.get(tcfg.get('build_group', ''))
        if target is not None and 'id' in target:
            in_group, _ = self.api.many(f'/v1/betaGroups/{target["id"]}/builds')
            if any(b['id'] == build['id'] for b in in_group):
                self.rep.add(S, f'build {num} in {tcfg["build_group"]}', 'ok', 'yes')
            else:
                if self.apply:
                    self.api.post(f'/v1/betaGroups/{target["id"]}/relationships/builds', {'data': [{'type': 'builds', 'id': build['id']}]})
                self.rep.add(S, f'build {num} in {tcfg["build_group"]}', 'fixed' if self.apply else 'missing', 'no', 'yes')
        sub = self.api.one(f'/v1/builds/{build["id"]}/betaAppReviewSubmission')
        state = (sub or {}).get('attributes', {}).get('betaReviewState')
        if state:
            self.rep.add(S, f'beta review of build {num}', 'info', state)
        elif self.apply and self.submit_beta:
            self.api.post('/v1/betaAppReviewSubmissions', body('betaAppReviewSubmissions', rels={'build': rel('builds', build['id'])}))
            self.rep.add(S, f'beta review of build {num}', 'created', '', 'submitted')
        else:
            self.rep.add(S, f'beta review of build {num}', 'missing', 'not submitted', 'apply --submit-beta')
        g = next((g for g in tcfg.get('groups') or [] if g.get('public_link_limit')), None)
        if g and g['name'] in by_name and 'id' in by_name[g['name']]:
            grp = by_name[g['name']]
            a = grp.get('attributes') or {}
            if state != 'APPROVED' and not a.get('publicLinkEnabled'):
                self.rep.add(S, f'public link ({g["name"]})', 'info', 'off', 'after Apple approves the beta')
            else:
                self.attrs(S, grp, {'publicLinkEnabled': True, 'publicLinkLimitEnabled': True, 'publicLinkLimit': g['public_link_limit']},
                           None, 'betaGroups')


def bundle_id(api: Api, store: Store) -> Report:
    rep = Report()
    cfg = store.cfg
    found, _ = api.many('/v1/bundleIds', **{'filter[identifier]': cfg['bundle_id']})
    if any(b['attributes'].get('identifier') == cfg['bundle_id'] for b in found):
        rep.add('Bundle ID', cfg['bundle_id'], 'ok', 'registered')
        return rep
    if api.read_only:
        rep.add('Bundle ID', cfg['bundle_id'], 'missing', 'not registered')
        return rep
    api.post('/v1/bundleIds', body('bundleIds', {'identifier': cfg['bundle_id'], 'name': cfg.get('bundle_name') or cfg['bundle_id'],
                                                 'platform': 'IOS'}))
    rep.add('Bundle ID', cfg['bundle_id'], 'created', '', 'registered')
    return rep


def stage(store: Store, dest: Path) -> Report:
    """Copies what check/apply need (this script, appstore.json, the listing, the .png screenshots) into dest, for the CI repo."""
    rep, cfg = Report(), store.cfg
    want = (cfg.get('version') or {}).get('version')
    app_json = store.dir.parent / 'app.json'
    if want and app_json.exists():
        have = json.loads(app_json.read_text(encoding='utf-8')).get('versionName')
        if have != want:
            raise ConfigError(f'appstore.json version {want} differs from app.json versionName {have}: update appstore.json')
    files = [cfg['listing']]
    for folder in (cfg.get('screenshots') or {}).values():
        files += [f'{folder}/{p.name}' for p in sorted((store.dir / folder).glob('*.png'))]
    files += [i['review_screenshot'] for i in cfg.get('iap') or [] if i.get('review_screenshot')]
    if dest.exists():
        shutil.rmtree(dest)
    for name in files:
        (dest / name).parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(store.dir / name, dest / name)
    shutil.copy2(store.dir / 'appstore.json', dest / 'appstore.json')
    for own in ('asc.py', 'README.md'):
        shutil.copy2(Path(__file__).with_name(own), dest / own)
    rep.add('Stage', str(dest), 'ok', f'{len(files) + 3} files')
    return rep


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description='Compare (check) or update (apply) an app\'s App Store Connect pages from its store/ folder.')
    ap.add_argument('command', choices=('check', 'apply', 'bundle-id', 'stage'))
    ap.add_argument('store_dir', help='the folder with appstore.json')
    ap.add_argument('--report', help='folder for report.md and state.json')
    ap.add_argument('--submit-beta', action='store_true', help='apply: also submit the newest build for TestFlight beta review')
    ap.add_argument('--to', help='stage: the folder to copy into (replaced)')
    args = ap.parse_args(argv)
    try:
        store = Store.load(args.store_dir)
        if args.command == 'stage':
            if not args.to:
                raise ConfigError('stage needs --to <folder>')
            print(stage(store, Path(args.to)).markdown('stage'))
            return 0
        api = Api(token_from_env(), read_only=args.command == 'check')
        rep = bundle_id(api, store) if args.command == 'bundle-id' else Sync(api, store, args.command == 'apply', args.submit_beta).run()
    except (ConfigError, AscError) as err:
        print(f'stopped: {err}', file=sys.stderr)
        return 2
    title = f'{store.cfg["bundle_id"]}: {args.command} ({dt.datetime.now().strftime("%Y-%m-%d %H:%M")})'
    text = rep.markdown(title)
    print(text)
    if args.report:
        out = Path(args.report)
        out.mkdir(parents=True, exist_ok=True)
        (out / 'report.md').write_text(text, encoding='utf-8')
        (out / 'state.json').write_text(json.dumps(rep.state, ensure_ascii=False, indent=1), encoding='utf-8')
    if args.command == 'check':
        print(f'{rep.problems()} difference(s); nothing was changed ({api.writes} writes).')
        return 0
    return 1 if any(r[2] == 'error' for r in rep.rows) else 0


if __name__ == '__main__':
    sys.exit(main())
