import AppKit
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers
let dir = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
for size in [16, 32, 64, 128, 256, 512, 1024] {
    let c = CGContext(data: nil, width: size, height: size, bitsPerComponent: 8,
        bytesPerRow: size * 4, space: CGColorSpaceCreateDeviceRGB(),
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    c.scaleBy(x: CGFloat(size)/40, y: CGFloat(size)/40)
    c.translateBy(x: 0, y: 40); c.scaleBy(x: 1, y: -1)
    c.setFillColor(CGColor(red: 0.33, green: 0.41, blue: 0.92, alpha: 1))
    c.addPath(CGPath(roundedRect: CGRect(x: 1, y: 1, width: 38, height: 38), cornerWidth: 10, cornerHeight: 10, transform: nil)); c.fillPath()
    c.setFillColor(CGColor(gray: 1, alpha: 1))
    c.move(to: CGPoint(x: 12, y: 8)); c.addLine(to: CGPoint(x: 23, y: 8))
    c.addLine(to: CGPoint(x: 29, y: 14)); c.addLine(to: CGPoint(x: 29, y: 32))
    c.addLine(to: CGPoint(x: 12, y: 32)); c.closePath(); c.fillPath()
    c.setStrokeColor(CGColor(red: 0.33, green: 0.41, blue: 0.92, alpha: 1)); c.setLineWidth(2)
    for y in [20,25] { c.move(to: CGPoint(x: 16,y: y)); c.addLine(to: CGPoint(x: 25,y: y)); c.strokePath() }
    let image = c.makeImage()!
    let url = dir.appendingPathComponent("icon_\(size).png")
    let dest = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil)!
    CGImageDestinationAddImage(dest, image, nil); CGImageDestinationFinalize(dest)
}
