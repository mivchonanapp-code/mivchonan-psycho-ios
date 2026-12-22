import SwiftUI
import AVFoundation

/// Entry point: the whole app is the bundled web build (folder reference "web", see project.yml) shown full-screen.
@main
struct MivchonanApp: App {
    init() {
        // Only short answer sounds (Settings → "צלילים"): they follow the ring/silent switch and never stop the user's music.
        try? AVAudioSession.sharedInstance().setCategory(.ambient)
    }

    var body: some Scene {
        WindowGroup {
            // Edge to edge: the page pads itself with env(safe-area-inset-*) (viewport-fit=cover in index.html, tools/ios-sync.sh), so its own
            // background runs behind the Dynamic Island and the home bar. No forced colour scheme: the app's "לפי המכשיר" theme follows iOS.
            WebAppView()
                .ignoresSafeArea()
                .background(Color("LaunchBg").ignoresSafeArea())   // the page background (app.css --bg, light and dark), shown while a page loads
                .statusBarHidden(true)
        }
    }
}
