import UIKit
import WebKit
import Capacitor

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?
    private var privacyOverlayView: UIView?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(handleScreenCaptureChanged),
            name: UIScreen.capturedDidChangeNotification,
            object: nil
        )
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(handleScreenshotTaken),
            name: UIApplication.userDidTakeScreenshotNotification,
            object: nil
        )
        DispatchQueue.main.async {
            self.hardenWebViews()
            self.updateScreenCaptureShield()
        }
        return true
    }

    func applicationWillResignActive(_ application: UIApplication) {
        showPrivacyOverlay()
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        showPrivacyOverlay()
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
        updateScreenCaptureShield()
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        hardenWebViews()
        updateScreenCaptureShield()
    }

    func applicationWillTerminate(_ application: UIApplication) {
        NotificationCenter.default.removeObserver(self)
    }

    @objc private func handleScreenCaptureChanged() {
        DispatchQueue.main.async {
            self.updateScreenCaptureShield()
        }
    }

    @objc private func handleScreenshotTaken() {
        DispatchQueue.main.async {
            self.showPrivacyOverlay()
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) {
                self.updateScreenCaptureShield()
            }
        }
    }

    private func updateScreenCaptureShield() {
        if UIScreen.main.isCaptured {
            showPrivacyOverlay()
        } else {
            hidePrivacyOverlay()
        }
    }

    private func showPrivacyOverlay() {
        guard let win = self.window else { return }
        if privacyOverlayView == nil {
            let blurEffect = UIBlurEffect(style: .dark)
            let blurView = UIVisualEffectView(effect: blurEffect)
            blurView.frame = win.bounds
            blurView.autoresizingMask = [.flexibleWidth, .flexibleHeight]

            let label = UILabel()
            label.text = "Privasi Layar Lunea Dilindungi"
            label.textColor = .white
            label.font = UIFont.systemFont(ofSize: 17, weight: .semibold)
            label.textAlignment = .center
            label.translatesAutoresizingMaskIntoConstraints = false
            blurView.contentView.addSubview(label)
            NSLayoutConstraint.activate([
                label.centerXAnchor.constraint(equalTo: blurView.contentView.centerXAnchor),
                label.centerYAnchor.constraint(equalTo: blurView.contentView.centerYAnchor),
                label.leadingAnchor.constraint(greaterThanOrEqualTo: blurView.contentView.leadingAnchor, constant: 24),
                label.trailingAnchor.constraint(lessThanOrEqualTo: blurView.contentView.trailingAnchor, constant: -24)
            ])

            privacyOverlayView = blurView
        }
        if let overlay = privacyOverlayView, overlay.superview == nil {
            overlay.frame = win.bounds
            win.addSubview(overlay)
        }
    }

    private func hidePrivacyOverlay() {
        guard !UIScreen.main.isCaptured else { return }
        privacyOverlayView?.removeFromSuperview()
    }

    private func hardenWebViews() {
        guard let rootView = self.window?.rootViewController?.view else { return }
        lockWebViewsRecursively(in: rootView)
    }

    private func lockWebViewsRecursively(in view: UIView) {
        if let webView = view as? WKWebView {
            webView.allowsLinkPreview = false
            webView.scrollView.minimumZoomScale = 1.0
            webView.scrollView.maximumZoomScale = 1.0
            webView.scrollView.pinchGestureRecognizer?.isEnabled = false
        }
        for subview in view.subviews {
            lockWebViewsRecursively(in: subview)
        }
    }

    func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        return ApplicationDelegateProxy.shared.application(app, open: url, options: options)
    }

    func application(_ application: UIApplication, continue userActivity: NSUserActivity, restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void) -> Bool {
        return ApplicationDelegateProxy.shared.application(application, continue: userActivity, restorationHandler: restorationHandler)
    }

}
