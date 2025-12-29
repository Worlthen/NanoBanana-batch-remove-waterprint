/**
 * Watermark engine main module for Node.js
 * Using sharp library for image processing
 */

import sharp from 'sharp';
import { calculateAlphaMap } from './alphaMap.js';
import { removeWatermark } from './blendModes.js';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Asset paths
const BG_48_PATH = path.join(__dirname, '..', 'assets', 'bg_48.png');
const BG_96_PATH = path.join(__dirname, '..', 'assets', 'bg_96.png');

/**
 * Detect watermark configuration based on image size
 * @param {number} imageWidth - Image width
 * @param {number} imageHeight - Image height
 * @returns {Object} Watermark configuration {logoSize, marginRight, marginBottom}
 */
export function detectWatermarkConfig(imageWidth, imageHeight) {
    if (imageWidth > 1024 && imageHeight > 1024) {
        return {
            logoSize: 96,
            marginRight: 64,
            marginBottom: 64
        };
    } else {
        return {
            logoSize: 48,
            marginRight: 32,
            marginBottom: 32
        };
    }
}

/**
 * Calculate watermark position in image
 * @param {number} imageWidth - Image width
 * @param {number} imageHeight - Image height
 * @param {Object} config - Watermark configuration
 * @returns {Object} Watermark position {x, y, width, height}
 */
export function calculateWatermarkPosition(imageWidth, imageHeight, config) {
    const { logoSize, marginRight, marginBottom } = config;
    return {
        x: imageWidth - marginRight - logoSize,
        y: imageHeight - marginBottom - logoSize,
        width: logoSize,
        height: logoSize
    };
}

/**
 * Watermark engine class for Node.js using sharp
 */
export class WatermarkEngine {
    constructor(alphaMaps) {
        this.alphaMaps = alphaMaps;
    }

    static async create() {
        // Load and calculate alpha maps for both watermark sizes
        const [alphaMap48, alphaMap96] = await Promise.all([
            WatermarkEngine.loadAlphaMap(BG_48_PATH, 48),
            WatermarkEngine.loadAlphaMap(BG_96_PATH, 96)
        ]);

        return new WatermarkEngine({ 48: alphaMap48, 96: alphaMap96 });
    }

    static async loadAlphaMap(bgPath, size) {
        // Read the watermark background image - MUST ensure RGBA format (4 channels)
        // to match the browser canvas behavior where getImageData returns RGBA
        const { data, info } = await sharp(bgPath)
            .ensureAlpha()  // Ensure 4 channels (RGBA)
            .raw()
            .toBuffer({ resolveWithObject: true });

        // Verify we have RGBA data
        if (info.channels !== 4) {
            throw new Error(`Expected 4 channels (RGBA), got ${info.channels}`);
        }

        // Create ImageData-like object
        const imageData = {
            width: info.width,
            height: info.height,
            data: data
        };

        return calculateAlphaMap(imageData);
    }

    /**
     * Get alpha map for watermark size
     * @param {number} size - Watermark size (48 or 96)
     * @returns {Float32Array} Alpha map
     */
    getAlphaMap(size) {
        return this.alphaMaps[size];
    }

    /**
     * Remove watermark from image buffer
     * @param {Buffer} inputBuffer - Input image buffer
     * @returns {Promise<Buffer>} Processed image buffer
     */
    async removeWatermarkFromBuffer(inputBuffer) {
        // Get image metadata
        const metadata = await sharp(inputBuffer).metadata();
        const { width, height } = metadata;

        // Get raw pixel data
        const { data, info } = await sharp(inputBuffer)
            .ensureAlpha()
            .raw()
            .toBuffer({ resolveWithObject: true });

        // Create ImageData-like object
        const imageData = {
            width: info.width,
            height: info.height,
            data: new Uint8ClampedArray(data)
        };

        // Detect watermark configuration
        const config = detectWatermarkConfig(width, height);
        const position = calculateWatermarkPosition(width, height, config);

        // Get alpha map for watermark size
        const alphaMap = this.getAlphaMap(config.logoSize);

        // Remove watermark
        removeWatermark(imageData, alphaMap, position);

        // Convert back to buffer using sharp
        const outputBuffer = await sharp(Buffer.from(imageData.data), {
            raw: {
                width: info.width,
                height: info.height,
                channels: 4
            }
        })
            .png()
            .toBuffer();

        return outputBuffer;
    }

    /**
     * Get watermark information
     * @param {number} imageWidth - Image width
     * @param {number} imageHeight - Image height
     * @returns {Object} Watermark information
     */
    getWatermarkInfo(imageWidth, imageHeight) {
        const config = detectWatermarkConfig(imageWidth, imageHeight);
        const position = calculateWatermarkPosition(imageWidth, imageHeight, config);
        return { size: config.logoSize, position, config };
    }
}
