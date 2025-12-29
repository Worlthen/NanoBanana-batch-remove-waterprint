/**
 * Batch processor module
 * Handles scanning, filtering, and processing multiple images
 * Now with custom logo watermark support
 */

import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { WatermarkEngine } from './core/watermarkEngine.js';

// Supported image extensions
const SUPPORTED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];

/**
 * Check if file is a supported image format
 * @param {string} filePath - File path
 * @returns {boolean}
 */
function isSupportedImage(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    return SUPPORTED_EXTENSIONS.includes(ext);
}

/**
 * Recursively scan directory for image files
 * @param {string} dirPath - Directory path
 * @param {boolean} recursive - Whether to scan subdirectories
 * @returns {string[]} Array of image file paths
 */
export function scanDirectory(dirPath, recursive = false) {
    const images = [];

    function scan(dir) {
        const entries = fs.readdirSync(dir, { withFileTypes: true });

        for (const entry of entries) {
            const fullPath = path.join(dir, entry.name);

            if (entry.isDirectory() && recursive) {
                scan(fullPath);
            } else if (entry.isFile() && isSupportedImage(fullPath)) {
                images.push(fullPath);
            }
        }
    }

    scan(dirPath);
    return images;
}

/**
 * Get output file path
 * @param {string} inputPath - Input file path
 * @param {string} inputBase - Input base directory
 * @param {string} outputDir - Output directory
 * @returns {string} Output file path
 */
function getOutputPath(inputPath, inputBase, outputDir) {
    // Preserve relative directory structure
    const relativePath = path.relative(inputBase, inputPath);
    const outputPath = path.join(outputDir, relativePath);

    // Change extension to PNG for lossless output
    const parsed = path.parse(outputPath);
    return path.join(parsed.dir, `${parsed.name}_nowm.png`);
}

/**
 * Add custom logo watermark to image buffer
 * @param {Buffer} imageBuffer - Image buffer to add watermark to
 * @param {Buffer} logoBuffer - Logo image buffer
 * @param {Object} options - Watermark options
 * @param {number} options.logoSize - Size of logo (width/height)
 * @param {number} options.marginRight - Right margin
 * @param {number} options.marginBottom - Bottom margin
 * @param {number} options.opacity - Logo opacity (0-1)
 * @returns {Promise<Buffer>} Image buffer with watermark
 */
async function addLogoWatermark(imageBuffer, logoBuffer, options = {}) {
    const {
        logoSize = 96,
        marginRight = 32,
        marginBottom = 32,
        opacity = 0.7
    } = options;

    // Get image dimensions
    const metadata = await sharp(imageBuffer).metadata();
    const { width, height } = metadata;

    // Resize logo to desired size with transparency
    const resizedLogo = await sharp(logoBuffer)
        .resize(logoSize, logoSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .ensureAlpha()
        .toBuffer();

    // Apply opacity to logo
    const logoWithOpacity = await sharp(resizedLogo)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

    // Modify alpha channel for opacity
    const { data, info } = logoWithOpacity;
    const modifiedData = Buffer.from(data);
    for (let i = 3; i < modifiedData.length; i += 4) {
        modifiedData[i] = Math.round(modifiedData[i] * opacity);
    }

    const opaqueLogoBuffer = await sharp(modifiedData, {
        raw: { width: info.width, height: info.height, channels: 4 }
    }).png().toBuffer();

    // Calculate position (bottom-right corner)
    const left = width - marginRight - logoSize;
    const top = height - marginBottom - logoSize;

    // Composite logo onto image
    const result = await sharp(imageBuffer)
        .composite([{
            input: opaqueLogoBuffer,
            left: Math.max(0, left),
            top: Math.max(0, top),
            blend: 'over'
        }])
        .png()
        .toBuffer();

    return result;
}

/**
 * Batch process images
 * @param {Object} options - Processing options
 * @param {string} options.input - Input file or directory path
 * @param {string} options.output - Output directory path
 * @param {boolean} options.recursive - Whether to recursively scan subdirectories
 * @param {string} options.logo - Path to custom logo image (optional)
 * @param {number} options.logoSize - Logo size in pixels (default: 96)
 * @param {number} options.logoOpacity - Logo opacity 0-100 (default: 70)
 * @param {Function} options.onProgress - Progress callback (current, total, filename)
 * @param {Function} options.onError - Error callback (filename, error)
 * @returns {Promise<{success: number, failed: number, total: number}>}
 */
export async function batchProcess(options) {
    const {
        input,
        output,
        recursive = false,
        logo = null,
        logoSize = 96,
        logoOpacity = 70,
        onProgress,
        onError
    } = options;

    // Check if input exists
    if (!fs.existsSync(input)) {
        throw new Error(`输入路径不存在: ${input}`);
    }

    // Load logo if provided
    let logoBuffer = null;
    if (logo) {
        if (!fs.existsSync(logo)) {
            throw new Error(`Logo 文件不存在: ${logo}`);
        }
        logoBuffer = fs.readFileSync(logo);
    }

    // Collect image files to process
    let imageFiles = [];
    let inputBase = input;

    const inputStat = fs.statSync(input);
    if (inputStat.isFile()) {
        if (!isSupportedImage(input)) {
            throw new Error(`不支持的图像格式: ${input}`);
        }
        imageFiles = [input];
        inputBase = path.dirname(input);
    } else if (inputStat.isDirectory()) {
        imageFiles = scanDirectory(input, recursive);
        if (imageFiles.length === 0) {
            throw new Error(`未找到支持的图像文件: ${input}`);
        }
    } else {
        throw new Error(`无效的输入路径: ${input}`);
    }

    // Create output directory if it doesn't exist
    if (!fs.existsSync(output)) {
        fs.mkdirSync(output, { recursive: true });
    }

    // Initialize watermark engine
    const engine = await WatermarkEngine.create();

    // Process statistics
    const stats = { success: 0, failed: 0, total: imageFiles.length };

    // Process each image
    for (let i = 0; i < imageFiles.length; i++) {
        const inputPath = imageFiles[i];
        const filename = path.basename(inputPath);

        try {
            // Report progress
            if (onProgress) {
                onProgress(i + 1, stats.total, filename);
            }

            // Load image buffer
            const inputBuffer = fs.readFileSync(inputPath);

            // Remove Gemini watermark
            let outputBuffer = await engine.removeWatermarkFromBuffer(inputBuffer);

            // Add custom logo watermark if provided
            if (logoBuffer) {
                outputBuffer = await addLogoWatermark(outputBuffer, logoBuffer, {
                    logoSize: logoSize,
                    marginRight: 32,
                    marginBottom: 32,
                    opacity: logoOpacity / 100
                });
            }

            // Determine output path
            const outputPath = getOutputPath(inputPath, inputBase, output);

            // Ensure output directory exists
            const outputSubDir = path.dirname(outputPath);
            if (!fs.existsSync(outputSubDir)) {
                fs.mkdirSync(outputSubDir, { recursive: true });
            }

            // Save result
            fs.writeFileSync(outputPath, outputBuffer);

            stats.success++;
        } catch (error) {
            stats.failed++;
            if (onError) {
                onError(filename, error);
            }
        }
    }

    return stats;
}
