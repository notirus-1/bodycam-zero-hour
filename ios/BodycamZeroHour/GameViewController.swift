import UIKit
import WebKit

final class BundleSchemeHandler: NSObject, WKURLSchemeHandler {
    private var stoppedTasks = Set<ObjectIdentifier>()

    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        let taskID = ObjectIdentifier(urlSchemeTask)
        let fallbackURL = URL(string: "bodycam://app/index.html")!
        let requestURL = urlSchemeTask.request.url ?? fallbackURL

        guard let wwwRoot = Bundle.main.url(forResource: "www", withExtension: nil)?.standardizedFileURL else {
            sendResponse(
                for: urlSchemeTask,
                taskID: taskID,
                url: requestURL,
                statusCode: 404,
                contentType: "text/plain; charset=utf-8",
                data: Data("Bundle resource folder www not found".utf8)
            )
            return
        }

        var relativePath = requestURL.path
        while relativePath.hasPrefix("/") {
            relativePath.removeFirst()
        }
        if relativePath.isEmpty {
            relativePath = "index.html"
        }

        // Reject directory traversal attempts before resolving inside the bundle folder.
        if relativePath.contains("..") || relativePath.contains("\0") {
            sendResponse(
                for: urlSchemeTask,
                taskID: taskID,
                url: requestURL,
                statusCode: 404,
                contentType: "text/plain; charset=utf-8",
                data: Data("Forbidden path".utf8)
            )
            return
        }

        let fileURL = wwwRoot.appendingPathComponent(relativePath).standardizedFileURL
        let rootPrefix = wwwRoot.path.hasSuffix("/") ? wwwRoot.path : wwwRoot.path + "/"
        var isDirectory: ObjCBool = false

        guard fileURL.path.hasPrefix(rootPrefix),
              FileManager.default.fileExists(atPath: fileURL.path, isDirectory: &isDirectory),
              !isDirectory.boolValue,
              let data = try? Data(contentsOf: fileURL) else {
            sendResponse(
                for: urlSchemeTask,
                taskID: taskID,
                url: requestURL,
                statusCode: 404,
                contentType: "text/plain; charset=utf-8",
                data: Data("Not Found".utf8)
            )
            return
        }

        let contentType = Self.mimeType(for: fileURL.pathExtension)
        sendResponse(
            for: urlSchemeTask,
            taskID: taskID,
            url: requestURL,
            statusCode: 200,
            contentType: contentType,
            data: data
        )
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {
        stoppedTasks.insert(ObjectIdentifier(urlSchemeTask))
    }

    private func sendResponse(
        for urlSchemeTask: WKURLSchemeTask,
        taskID: ObjectIdentifier,
        url: URL,
        statusCode: Int,
        contentType: String,
        data: Data
    ) {
        let headers: [String: String] = [
            "Content-Type": contentType,
            "Content-Length": "\(data.count)",
            "Access-Control-Allow-Origin": "*"
        ]

        guard let response = HTTPURLResponse(
            url: url,
            statusCode: statusCode,
            httpVersion: "HTTP/1.1",
            headerFields: headers
        ) else {
            if !stoppedTasks.contains(taskID) {
                urlSchemeTask.didFailWithError(URLError(.cannotParseResponse))
            }
            stoppedTasks.remove(taskID)
            return
        }

        guard !stoppedTasks.contains(taskID) else {
            stoppedTasks.remove(taskID)
            return
        }
        urlSchemeTask.didReceive(response)

        guard !stoppedTasks.contains(taskID) else {
            stoppedTasks.remove(taskID)
            return
        }
        urlSchemeTask.didReceive(data)

        guard !stoppedTasks.contains(taskID) else {
            stoppedTasks.remove(taskID)
            return
        }
        urlSchemeTask.didFinish()
    }

    private static func mimeType(for fileExtension: String) -> String {
        switch fileExtension.lowercased() {
        case "html":
            return "text/html; charset=utf-8"
        case "css":
            return "text/css; charset=utf-8"
        case "js":
            return "application/javascript; charset=utf-8"
        case "png":
            return "image/png"
        case "json":
            return "application/json"
        default:
            return "application/octet-stream"
        }
    }
}

final class GameViewController: UIViewController, WKScriptMessageHandler {
    private var webView: WKWebView!
    private let schemeHandler = BundleSchemeHandler()
    private let lightImpact = UIImpactFeedbackGenerator(style: .light)
    private let mediumImpact = UIImpactFeedbackGenerator(style: .medium)
    private let heavyImpact = UIImpactFeedbackGenerator(style: .heavy)

    deinit {
        webView?.configuration.userContentController.removeScriptMessageHandler(forName: "iosHaptic")
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black

        lightImpact.prepare()
        mediumImpact.prepare()
        heavyImpact.prepare()

        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(schemeHandler, forURLScheme: "bodycam")
        config.userContentController.add(self, name: "iosHaptic")
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.defaultWebpagePreferences.allowsContentJavaScript = true

        let webView = WKWebView(frame: view.bounds, configuration: config)
        webView.translatesAutoresizingMaskIntoConstraints = false
        webView.isOpaque = false
        webView.backgroundColor = .black
        webView.scrollView.backgroundColor = .black
        webView.scrollView.isScrollEnabled = false
        webView.scrollView.bounces = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.scrollView.pinchGestureRecognizer?.isEnabled = false

        view.addSubview(webView)
        NSLayoutConstraint.activate([
            webView.topAnchor.constraint(equalTo: view.topAnchor),
            webView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            webView.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        ])

        self.webView = webView
        webView.load(URLRequest(url: URL(string: "bodycam://app/index.html")!))
    }

    func userContentController(
        _ userContentController: WKUserContentController,
        didReceive message: WKScriptMessage
    ) {
        guard message.name == "iosHaptic" else { return }

        let ms: Double
        if let intValue = message.body as? Int {
            ms = Double(intValue)
        } else if let doubleValue = message.body as? Double {
            ms = doubleValue
        } else if let numberValue = message.body as? NSNumber {
            ms = numberValue.doubleValue
        } else {
            ms = 25
        }

        if ms >= 55 {
            heavyImpact.impactOccurred()
            heavyImpact.prepare()
        } else if ms >= 26 {
            mediumImpact.impactOccurred()
            mediumImpact.prepare()
        } else {
            lightImpact.impactOccurred()
            lightImpact.prepare()
        }
    }

    override var prefersStatusBarHidden: Bool {
        return true
    }

    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge {
        return .all
    }

    override var supportedInterfaceOrientations: UIInterfaceOrientationMask {
        return .landscape
    }

    override var shouldAutorotate: Bool {
        return true
    }
}
