import SwiftUI
import WebKit
import UIKit
import os

let appLog = Logger(subsystem: "com.mivchonan.psycho", category: "app")

/// Hosts the offline web app. Files come from the app bundle through the custom "app://" scheme, so localStorage has a
/// stable origin and the user's progress survives app updates.
struct WebAppView: UIViewRepresentable {
    func makeCoordinator() -> Bridge { Bridge() }
    func makeUIView(context: Context) -> WKWebView { context.coordinator.makeWebView() }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
}

/// Native side of bridge.js: window.Android (haptics), window.Billing (App Store purchase), the localStorage backup and web logs;
/// also shows alert()/confirm() dialogs (the app uses its own overlays today), which WKWebView silently drops without a UI delegate.
@MainActor
final class Bridge: NSObject, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate {
    private weak var web: WKWebView?
    private let store = StoreBridge()
    private let backup = StorageBackup()
    private let light = UIImpactFeedbackGenerator(style: .light)
    private let heavy = UIImpactFeedbackGenerator(style: .heavy)
    private let smoke = ProcessInfo.processInfo.arguments.contains("-smoke")   // CI smoke test (tools/smoke.sh)

    func makeWebView() -> WKWebView {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(BundleSchemeHandler(verbose: smoke), forURLScheme: "app")
        config.websiteDataStore = .default()
        config.mediaTypesRequiringUserActionForPlayback = []
        config.allowsInlineMediaPlayback = true
        let scripts = config.userContentController
        scripts.add(self, name: "native")
        for source in userScripts() {
            scripts.addUserScript(WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }

        let web = WKWebView(frame: .zero, configuration: config)
        web.isOpaque = false
        web.backgroundColor = .clear
        web.scrollView.backgroundColor = .clear
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.allowsLinkPreview = false
        web.allowsBackForwardNavigationGestures = false   // every screen has its own back button; an edge swipe would replay history
        web.navigationDelegate = self
        web.uiDelegate = self
        #if DEBUG
        if #available(iOS 16.4, *) { web.isInspectable = true }
        #endif
        self.web = web

        store.onChange = { [weak self] json in self?.pushBilling(json) }
        store.start()
        NotificationCenter.default.addObserver(self, selector: #selector(becameActive),
                                               name: UIApplication.didBecomeActiveNotification, object: nil)
        web.load(URLRequest(url: URL(string: "app://local/index.html")!))
        return web
    }

    /// Order matters: the backup is restored before anything else touches localStorage.
    private func userScripts() -> [String] {
        var list: [String] = []
        if let saved = backup.load() {
            list.append("(function(){try{if(localStorage.length===0){var d=\(saved);for(var k in d){localStorage.setItem(k,d[k]);}}}catch(e){}})();")
        }
        for name in ["bridge"] + (smoke ? ["smoke"] : []) {
            if let url = Bundle.main.url(forResource: name, withExtension: "js"), let js = try? String(contentsOf: url, encoding: .utf8) {
                list.append(js)
            } else {
                appLog.error("missing \(name, privacy: .public).js in the bundle")
            }
        }
        return list
    }

    @objc private func becameActive() {
        Task { await store.refresh() }   // like Android's onResume: refunds, Ask to Buy approvals, purchases made elsewhere
    }

    private func pushBilling(_ json: String) {
        web?.evaluateJavaScript("window.__nativeBilling && window.__nativeBilling(\(json))", completionHandler: nil)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let op = body["op"] as? String else { return }
        switch op {
        case "vibrate":
            let ms = (body["ms"] as? NSNumber)?.intValue ?? 30
            (ms > 80 ? heavy : light).impactOccurred()
        case "buy":
            store.buy()
        case "restore":
            store.restore()
        case "storage":
            if let data = body["data"] as? String { backup.save(data) }
        case "log":
            let msg = body["msg"] as? String ?? ""
            appLog.notice("web \(msg, privacy: .public)")
        default:
            break
        }
    }

    /// Only bundled pages (app://) load in the web view; anything else (a mailto: link) opens outside the app.
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url, let scheme = url.scheme?.lowercased() else { decisionHandler(.cancel); return }
        if scheme == "app" || scheme == "about" { decisionHandler(.allow); return }
        UIApplication.shared.open(url)
        decisionHandler(.cancel)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        pushBilling(store.stateJSON())
    }

    // MARK: alert() / confirm() — not used by the page today; kept so a future dialog can never be dropped silently.

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo,
                 completionHandler: @escaping () -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "אישור", style: .default) { _ in completionHandler() })
        if !present(alert, from: webView) { completionHandler() }
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo,
                 completionHandler: @escaping (Bool) -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "ביטול", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "אישור", style: .default) { _ in completionHandler(true) })
        if !present(alert, from: webView) { completionHandler(false) }
    }

    /// Presents on the top-most view controller; false when there is none (the caller then answers the page itself).
    private func present(_ alert: UIAlertController, from webView: WKWebView) -> Bool {
        guard var top = webView.window?.rootViewController else { return false }
        while let next = top.presentedViewController { top = next }
        top.present(alert, animated: true)
        return true
    }

    /// iOS may kill the web content process in the background (memory pressure); without a reload the screen stays blank.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        appLog.notice("web content process terminated, reloading")
        webView.reload()
    }
}

/// A copy of the page's localStorage in Application Support, rewritten whenever the page changes it (bridge.js). WebKit may drop a
/// custom-scheme origin's storage (low disk space, storage policies); the copy is put back when the page starts with none.
final class StorageBackup {
    private let url: URL = {
        let dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir.appendingPathComponent("localStorage.json")
    }()

    func save(_ json: String) {
        do { try Data(json.utf8).write(to: url, options: .atomic) } catch { appLog.error("backup failed: \(error.localizedDescription, privacy: .public)") }
    }

    /// The saved JSON object, only if it parses (it is pasted into a script).
    func load() -> String? {
        guard let data = try? Data(contentsOf: url), (try? JSONSerialization.jsonObject(with: data)) is [String: Any] else { return nil }
        return String(data: data, encoding: .utf8)
    }
}

/// Serves app://local/<path> from the bundled "web" folder, with byte ranges (audio elements ask for ranges and won't play without them).
final class BundleSchemeHandler: NSObject, WKURLSchemeHandler {
    private let root = Bundle.main.resourceURL!.appendingPathComponent("web").standardizedFileURL
    private let verbose: Bool   // smoke test: log each audio request

    init(verbose: Bool) {
        self.verbose = verbose
        super.init()
    }
    private static let types = ["html": "text/html", "js": "text/javascript", "css": "text/css", "svg": "image/svg+xml",
                                "png": "image/png", "jpg": "image/jpeg", "webp": "image/webp", "ttf": "font/ttf", "woff2": "font/woff2",
                                "json": "application/json", "mp3": "audio/mpeg", "wav": "audio/wav"]

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        let raw = url.path.isEmpty || url.path == "/" ? "/index.html" : url.path
        let path = raw.removingPercentEncoding ?? raw
        let file = root.appendingPathComponent(String(path.dropFirst())).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"), let data = try? Data(contentsOf: file, options: .mappedIfSafe) else {
            appLog.error("not in bundle: \(path, privacy: .public)")
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        let mime = Self.types[file.pathExtension.lowercased()] ?? "application/octet-stream"
        var headers = ["Content-Type": mime + (mime.hasPrefix("text/") ? "; charset=utf-8" : ""), "Accept-Ranges": "bytes"]
        var status = 200
        var body = data
        if let header = task.request.value(forHTTPHeaderField: "Range"), let span = Self.range(header, count: data.count) {
            let (lo, hi) = span
            status = 206
            body = data.subdata(in: lo..<(hi + 1))
            headers["Content-Range"] = "bytes \(lo)-\(hi)/\(data.count)"
        }
        headers["Content-Length"] = "\(body.count)"
        if verbose && mime.hasPrefix("audio/") {
            let asked = task.request.value(forHTTPHeaderField: "Range") ?? "-", served = status, sent = body.count, size = data.count
            appLog.notice("serve \(path, privacy: .public) range=\(asked, privacy: .public) -> \(served) \(sent)/\(size)")
        }
        let response = HTTPURLResponse(url: url, statusCode: status, httpVersion: "HTTP/1.1", headerFields: headers)!
        task.didReceive(response)
        task.didReceive(body)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}

    /// "bytes=START-END", "bytes=START-" or "bytes=-SUFFIX" → inclusive (lo, hi); nil when it can't be served (then: the whole file).
    static func range(_ header: String, count: Int) -> (Int, Int)? {
        guard count > 0, header.hasPrefix("bytes=") else { return nil }
        let spec = header.dropFirst(6).split(separator: ",").first.map(String.init) ?? ""
        let parts = spec.split(separator: "-", omittingEmptySubsequences: false).map { $0.trimmingCharacters(in: .whitespaces) }
        guard parts.count == 2 else { return nil }
        let lo: Int
        var hi: Int
        if parts[0].isEmpty {
            guard let suffix = Int(parts[1]), suffix > 0 else { return nil }
            lo = max(0, count - suffix)
            hi = count - 1
        } else {
            guard let start = Int(parts[0]) else { return nil }
            lo = start
            hi = Int(parts[1]) ?? count - 1
        }
        hi = min(hi, count - 1)
        return lo <= hi ? (lo, hi) : nil
    }
}
