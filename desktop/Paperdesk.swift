import AppKit
import PDFKit
import UniformTypeIdentifiers

final class AppDelegate: NSObject, NSApplicationDelegate, NSWindowDelegate {
    var window: NSWindow!
    let pdf = PDFView()
    let status = NSTextField(labelWithString: "Open a PDF to begin")
    var matches: [PDFSelection] = []
    var matchIndex = 0

    func applicationDidFinishLaunching(_ notification: Notification) {
        makeMenu()
        makeWindow()
    }
    func makeWindow() {
        if window != nil { window.makeKeyAndOrderFront(nil); return }
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1000, height: 760),
            styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.title = "Paperdesk"
        window.delegate = self
        window.isReleasedWhenClosed = false
        window.minSize = NSSize(width: 520, height: 350)
        window.center()
        let root = NSView()
        window.contentView = root
        let bar = NSStackView()
        bar.orientation = .horizontal
        bar.spacing = 8
        bar.alignment = .centerY
        bar.edgeInsets = NSEdgeInsets(top: 10, left: 12, bottom: 10, right: 12)
        func button(_ title: String, _ action: Selector) {
            let b = NSButton(title: title, target: self, action: action)
            b.bezelStyle = .rounded
            bar.addArrangedSubview(b)
        }
        button("Open", #selector(openDocument))
        button("‹", #selector(previous))
        button("›", #selector(next))
        button("−", #selector(zoomOut))
        button("+", #selector(zoomIn))
        button("Fit", #selector(fit))
        button("Rotate", #selector(rotatePage))
        button("Find", #selector(findText))
        button("Print", #selector(printDocument))
        status.textColor = .secondaryLabelColor
        status.font = .systemFont(ofSize: 12)
        bar.addArrangedSubview(status)
        pdf.autoScales = true
        pdf.displayMode = .singlePageContinuous
        pdf.displayDirection = .vertical
        pdf.backgroundColor = .windowBackgroundColor
        for v in [bar, pdf] as [NSView] {
            v.translatesAutoresizingMaskIntoConstraints = false
            root.addSubview(v)
        }
        NSLayoutConstraint.activate([
            bar.topAnchor.constraint(equalTo: root.topAnchor),
            bar.leadingAnchor.constraint(equalTo: root.leadingAnchor),
            bar.trailingAnchor.constraint(lessThanOrEqualTo: root.trailingAnchor),
            pdf.topAnchor.constraint(equalTo: bar.bottomAnchor),
            pdf.leadingAnchor.constraint(equalTo: root.leadingAnchor),
            pdf.trailingAnchor.constraint(equalTo: root.trailingAnchor),
            pdf.bottomAnchor.constraint(equalTo: root.bottomAnchor)
        ])
        NotificationCenter.default.addObserver(self, selector: #selector(pageChanged), name: .PDFViewPageChanged, object: pdf)
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }
    func makeMenu() {
        let main = NSMenu()
        func menu(_ title: String) -> NSMenu {
            let item = NSMenuItem(title: title, action: nil, keyEquivalent: "")
            let sub = NSMenu(title: title)
            item.submenu = sub; main.addItem(item); return sub
        }
        func add(_ menu: NSMenu, _ title: String, _ action: Selector, _ key: String, target: AnyObject? = nil) {
            let item = NSMenuItem(title: title, action: action, keyEquivalent: key)
            item.target = target; menu.addItem(item)
        }
        let app = menu("Paperdesk")
        add(app, "About Paperdesk", #selector(NSApplication.orderFrontStandardAboutPanel(_:)), "", target: NSApp)
        add(app, "Make Default PDF Viewer…", #selector(makeDefault), "", target: self)
        app.addItem(.separator())
        add(app, "Quit Paperdesk", #selector(NSApplication.terminate(_:)), "q", target: NSApp)
        let file = menu("File")
        add(file, "Open…", #selector(openDocument), "o", target: self)
        add(file, "Print…", #selector(printDocument), "p", target: self)
        file.addItem(.separator())
        add(file, "Close", #selector(NSWindow.performClose(_:)), "w")
        let view = menu("View")
        add(view, "Find…", #selector(findText), "f", target: self)
        add(view, "Find Next", #selector(findNext), "g", target: self)
        add(view, "Next Page", #selector(next), "", target: self)
        add(view, "Previous Page", #selector(previous), "", target: self)
        add(view, "Fit Page", #selector(fit), "", target: self)
        NSApp.mainMenu = main
    }
    func application(_ application: NSApplication, open urls: [URL]) {
        if window == nil { makeWindow() }
        if let url = urls.first { show(url) }
        window.makeKeyAndOrderFront(nil)
    }
    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        if !flag { makeWindow() }
        return true
    }
    func show(_ url: URL) {
        guard url.isFileURL, let document = PDFDocument(url: url) else {
            let alert = NSAlert(); alert.messageText = "Unable to open this PDF"
            alert.informativeText = "The file may be damaged or unsupported."; alert.runModal(); return
        }
        if document.isLocked {
            let alert = NSAlert(); alert.messageText = "This PDF is password protected"
            let field = NSSecureTextField(frame: NSRect(x: 0, y: 0, width: 240, height: 24))
            alert.accessoryView = field; alert.addButton(withTitle: "Unlock"); alert.addButton(withTitle: "Cancel")
            guard alert.runModal() == .alertFirstButtonReturn, document.unlock(withPassword: field.stringValue) else { return }
        }
        pdf.document = document
        matches = []; matchIndex = 0
        window.title = url.lastPathComponent + " — Paperdesk"
        pdf.autoScales = true
        pageChanged()
    }
    @objc func openDocument() {
        let panel = NSOpenPanel()
        panel.allowedContentTypes = [.pdf]; panel.allowsMultipleSelection = false
        if panel.runModal() == .OK, let url = panel.url {
            if window == nil { makeWindow() }; show(url)
        }
    }
    @objc func pageChanged() {
        guard let doc = pdf.document, let p = pdf.currentPage else { status.stringValue = "Open a PDF to begin"; return }
        status.stringValue = "\(doc.index(for: p) + 1) / \(doc.pageCount)"
    }
    @objc func previous() { pdf.goToPreviousPage(nil) }
    @objc func next() { pdf.goToNextPage(nil) }
    @objc func zoomIn() { pdf.zoomIn(nil) }
    @objc func zoomOut() { pdf.zoomOut(nil) }
    @objc func fit() { pdf.autoScales = true }
    @objc func rotatePage() {
        if let page = pdf.currentPage { page.rotation = (page.rotation + 90) % 360; pdf.layoutDocumentView() }
    }
    @objc func findText() {
        guard let doc = pdf.document else { return }
        let alert = NSAlert(); alert.messageText = "Find in PDF"
        let field = NSTextField(frame: NSRect(x: 0, y: 0, width: 260, height: 24))
        field.placeholderString = "Search text"; alert.accessoryView = field
        alert.addButton(withTitle: "Find"); alert.addButton(withTitle: "Cancel")
        alert.window.initialFirstResponder = field
        guard alert.runModal() == .alertFirstButtonReturn, !field.stringValue.isEmpty else { return }
        matches = doc.findString(field.stringValue, withOptions: .caseInsensitive)
        matchIndex = 0
        if matches.isEmpty {
            let none = NSAlert(); none.messageText = "No matches found"; none.runModal()
        } else { selectMatch() }
    }
    func selectMatch() {
        guard !matches.isEmpty else { return }
        pdf.setCurrentSelection(matches[matchIndex], animate: true)
        pdf.go(to: matches[matchIndex])
    }
    @objc func findNext() {
        guard !matches.isEmpty else { findText(); return }
        matchIndex = (matchIndex + 1) % matches.count; selectMatch()
    }
    @objc func printDocument() {
        guard let doc = pdf.document else { return }
        let info = NSPrintInfo.shared.copy() as! NSPrintInfo
        if let operation = doc.printOperation(for: info, scalingMode: .pageScaleToFit, autoRotate: true) {
            operation.runModal(for: window, delegate: nil, didRun: nil, contextInfo: nil)
        }
    }
    @objc func makeDefault() {
        let alert = NSAlert()
        alert.messageText = "Make Paperdesk your default PDF viewer?"
        alert.informativeText = "macOS will use Paperdesk when you open PDF files."
        alert.addButton(withTitle: "Make Default"); alert.addButton(withTitle: "Cancel")
        guard alert.runModal() == .alertFirstButtonReturn else { return }
        Task { @MainActor in
            do {
                try await NSWorkspace.shared.setDefaultApplication(at: Bundle.main.bundleURL, toOpen: UTType.pdf)
                let result = NSAlert(); result.messageText = "Default PDF viewer updated"; result.runModal()
            } catch {
                let result = NSAlert(); result.messageText = "Could not change the default"
                result.informativeText = error.localizedDescription; result.runModal()
            }
        }
    }
}
let app = NSApplication.shared
let delegate = AppDelegate()
app.setActivationPolicy(.regular)
app.delegate = delegate
withExtendedLifetime(delegate) { app.run() }
