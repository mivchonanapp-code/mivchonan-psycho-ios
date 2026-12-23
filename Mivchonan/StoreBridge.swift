import Foundation
import StoreKit

/// The one-time "psycho_full_unlock" purchase through the App Store (StoreKit 2). Same contract as the Android AppPlugin.java: the page
/// reads Billing.state() and hears about changes through onBillingState (bridge.js); the App Store is the source of truth.
@MainActor
final class StoreBridge {
    static let productID = "psycho_full_unlock"   // Play keeps "full_unlock", but App Store IDs are account-wide and grade 2 has it (web/access.js names no ID)
    var onChange: ((String) -> Void)?

    private var product: Product?
    private var ready = false, known = false, owned = false, pending = false, busy = false
    private var error = ""
    private var trail: [String] = []   // last steps, for the device log
    private var updates: Task<Void, Never>?

    func start() {
        guard updates == nil else { return }
        // Purchases that finish outside the buy sheet: Ask to Buy approvals, interrupted purchases, refunds, offer codes.
        updates = Task { [weak self] in
            for await result in Transaction.updates { await self?.apply(result) }
        }
        Task { [self] in
            _ = await loadProduct()
            await refresh()
        }
    }

    func stateJSON() -> String {
        let state: [String: Any] = ["ready": ready, "known": known, "owned": owned, "pending": pending, "busy": busy,
                                    "price": product?.displayPrice ?? "", "canBuy": product != nil, "error": error,
                                    "log": trail.joined(separator: " · ")]
        guard let data = try? JSONSerialization.data(withJSONObject: state), let json = String(data: data, encoding: .utf8) else { return "{}" }
        return json
    }

    private func note(_ step: String) {
        appLog.notice("billing \(step, privacy: .public)")
        trail.append(step)
        if trail.count > 10 { trail.removeFirst(trail.count - 10) }
    }

    private func push() { onChange?(stateJSON()) }

    private func loadProduct() async -> Bool {
        do {
            let list = try await Product.products(for: [Self.productID])
            product = list.first
            note("details n=\(list.count)")
        } catch {
            note("details failed: \(error.localizedDescription)")
        }
        ready = true
        push()
        return product != nil
    }

    /// Re-reads what this Apple ID owns (works offline from StoreKit's cache; drops a refunded purchase).
    func refresh() async {
        var has = false
        for await result in Transaction.currentEntitlements {
            if case .verified(let transaction) = result, transaction.productID == Self.productID, transaction.revocationDate == nil {
                has = true
            }
        }
        owned = has
        if has { pending = false }
        known = true
        note("owned=\(has)")
        push()
    }

    func buy() {
        error = ""
        busy = true   // bridge.js marks the page's copy busy itself; pushing here would re-render the screen mid-tap
        note("buy details=\(product != nil)")
        Task { [self] in
            defer { busy = false; push() }
            if product == nil {
                let found = await loadProduct()   // the store was slow, or the product only just went live
                if !found { error = "noproduct"; return }
            }
            guard let product else { return }
            do {
                switch try await product.purchase() {
                case .success(let verification):
                    if case .verified(let transaction) = verification {
                        await transaction.finish()
                        owned = true
                        pending = false
                        known = true
                        note("bought")
                    } else {
                        error = "buy unverified"
                        note(error)
                    }
                case .userCancelled:
                    error = "canceled"
                    note("canceled")
                case .pending:
                    pending = true   // Ask to Buy (a family organiser must approve) or a payment check; the result arrives through Transaction.updates
                    note("pending")
                @unknown default:
                    note("unknown purchase result")
                }
            } catch let failure {
                error = "buy \(failure.localizedDescription)"
                note(error)
            }
        }
    }

    /// "שחזור רכישה" on the full-version screen: syncs with the App Store (may ask for the Apple ID password), then re-reads ownership.
    func restore() {
        note("restore")
        Task { [self] in
            do { try await AppStore.sync() } catch let failure { note("sync failed: \(failure.localizedDescription)") }
            await refresh()
        }
    }

    private func apply(_ result: VerificationResult<Transaction>) async {
        guard case .verified(let transaction) = result else { note("update unverified"); return }
        if transaction.productID == Self.productID {
            owned = transaction.revocationDate == nil
            pending = false
            known = true
            note("update owned=\(owned)")
        }
        await transaction.finish()
        push()
    }
}
