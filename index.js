#!/usr/bin/env node
/**
 * Gemini Watermark Remover - Batch CLI Tool
 * A command-line tool for batch removing Gemini AI watermarks from images
 * With optional custom logo watermark support
 */

import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import path from 'path';
import { batchProcess } from './processor.js';

const program = new Command();

program
    .name('gwm-batch')
    .description('批量去除 Gemini AI 图像水印工具 (支持添加自定义 Logo)')
    .version('1.1.0')
    .requiredOption('-i, --input <path>', '输入文件或文件夹路径')
    .option('-o, --output <path>', '输出文件夹路径', './output')
    .option('-r, --recursive', '递归处理子文件夹', false)
    .option('-l, --logo <path>', '自定义 Logo 图片路径 (可选)')
    .option('-s, --logo-size <number>', 'Logo 大小 (像素)', '96')
    .option('-p, --logo-opacity <number>', 'Logo 透明度 (0-100)', '70')
    .parse(process.argv);

const options = program.opts();

// Banner
console.log(chalk.cyan.bold('\n╔══════════════════════════════════════════════╗'));
console.log(chalk.cyan.bold('║  Gemini Watermark Remover - Batch CLI Tool   ║'));
console.log(chalk.cyan.bold('╚══════════════════════════════════════════════╝\n'));

console.log(chalk.gray(`输入路径: ${path.resolve(options.input)}`));
console.log(chalk.gray(`输出路径: ${path.resolve(options.output)}`));
console.log(chalk.gray(`递归处理: ${options.recursive ? '是' : '否'}`));
if (options.logo) {
    console.log(chalk.green(`自定义Logo: ${path.resolve(options.logo)}`));
    console.log(chalk.green(`Logo大小: ${options.logoSize}px`));
    console.log(chalk.green(`Logo透明度: ${options.logoOpacity}%`));
}
console.log('');

const spinner = ora('正在初始化...').start();

async function main() {
    try {
        const startTime = Date.now();

        const stats = await batchProcess({
            input: options.input,
            output: options.output,
            recursive: options.recursive,
            logo: options.logo || null,
            logoSize: parseInt(options.logoSize, 10),
            logoOpacity: parseInt(options.logoOpacity, 10),
            onProgress: (current, total, filename) => {
                spinner.text = `处理中 [${current}/${total}]: ${filename}`;
            },
            onError: (filename, error) => {
                spinner.warn(chalk.yellow(`处理失败: ${filename} - ${error.message}`));
                spinner.start();
            }
        });

        const duration = ((Date.now() - startTime) / 1000).toFixed(2);

        spinner.succeed(chalk.green('处理完成!'));
        console.log('');
        console.log(chalk.white('━'.repeat(40)));
        console.log(chalk.white(`总计: ${stats.total} 张图像`));
        console.log(chalk.green(`成功: ${stats.success} 张`));
        if (stats.failed > 0) {
            console.log(chalk.red(`失败: ${stats.failed} 张`));
        }
        console.log(chalk.gray(`耗时: ${duration} 秒`));
        console.log(chalk.gray(`输出目录: ${path.resolve(options.output)}`));
        if (options.logo) {
            console.log(chalk.cyan(`已添加自定义 Logo 水印`));
        }
        console.log(chalk.white('━'.repeat(40)));

    } catch (error) {
        spinner.fail(chalk.red(`错误: ${error.message}`));
        process.exit(1);
    }
}

main();
