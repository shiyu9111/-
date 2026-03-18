import Foundation
import CoreImage
import CoreGraphics

if CommandLine.arguments.count < 3 {
  fputs("Usage: swift scripts/generate_qr.swift <url> <output_png>\n", stderr)
  exit(1)
}

let targetURL = CommandLine.arguments[1]
let outputPath = CommandLine.arguments[2]

guard let data = targetURL.data(using: .utf8) else {
  fputs("Failed to encode URL as UTF-8.\n", stderr)
  exit(1)
}

guard let filter = CIFilter(name: "CIQRCodeGenerator") else {
  fputs("Failed to create CIQRCodeGenerator filter.\n", stderr)
  exit(1)
}

filter.setValue(data as NSData, forKey: "inputMessage")
filter.setValue("M", forKey: "inputCorrectionLevel")

guard let image = filter.outputImage else {
  fputs("Failed to generate QR image.\n", stderr)
  exit(1)
}

let scaled = image.transformed(by: CGAffineTransform(scaleX: 14, y: 14))
let context = CIContext()
let outputURL = URL(fileURLWithPath: outputPath)
let colorSpace = CGColorSpaceCreateDeviceGray()

do {
  try context.writePNGRepresentation(of: scaled, to: outputURL, format: .L8, colorSpace: colorSpace)
  print(outputPath)
} catch {
  fputs("Failed to write PNG: \(error)\n", stderr)
  exit(1)
}
