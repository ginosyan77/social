/**
 * Script for reading PDF files and extracting text
 * This script reads a PDF file and extracts its text content,
 * then saves it to a text file for easy reading
 * 
 * Usage: node back/scripts/read-pdf.js [pdfPath] [outputPath]
 * If paths are not provided, uses default paths:
 * - pdfPath: ../Կուրսային պաշտպանություն.pdf
 * - outputPath: ../Կուրսային պաշտպանություն.txt
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pdf from 'pdf-parse';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Extract text from PDF file
 * @param {string} pdfPath - Path to PDF file
 * @returns {Promise<string>} Extracted text content
 */
async function extractTextFromPDF(pdfPath) {
    try {
        console.log(`📄 Чтение PDF файла: ${pdfPath}`);
        
        // Проверка существования файла
        if (!fs.existsSync(pdfPath)) {
            throw new Error(`Файл не найден: ${pdfPath}`);
        }

        // Чтение PDF файла
        const dataBuffer = fs.readFileSync(pdfPath);
        
        // Парсинг PDF
        console.log('⏳ Извлечение текста из PDF...');
        const data = await pdf(dataBuffer);
        
        console.log(`✅ Текст успешно извлечен!`);
        console.log(`   - Количество страниц: ${data.numpages}`);
        console.log(`   - Количество символов: ${data.text.length}`);
        
        return data.text;
    } catch (error) {
        console.error('❌ Ошибка при чтении PDF:', error.message);
        throw error;
    }
}

/**
 * Save text to file
 * @param {string} text - Text content to save
 * @param {string} outputPath - Path to output file
 */
function saveTextToFile(text, outputPath) {
    try {
        console.log(`💾 Сохранение текста в файл: ${outputPath}`);
        
        // Создание директории, если не существует
        const outputDir = path.dirname(outputPath);
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }
        
        // Сохранение текста
        fs.writeFileSync(outputPath, text, 'utf-8');
        
        console.log(`✅ Текст успешно сохранен в файл!`);
        console.log(`   - Размер файла: ${(text.length / 1024).toFixed(2)} KB`);
    } catch (error) {
        console.error('❌ Ошибка при сохранении файла:', error.message);
        throw error;
    }
}

/**
 * Main function
 */
async function main() {
    try {
        // Получение путей из аргументов или использование значений по умолчанию
        // PDF файл находится в корне проекта (на уровень выше back/)
        const pdfPath = process.argv[2] || path.join(__dirname, '..', '..', 'Կուրսային պաշտպանություն.pdf');
        const outputPath = process.argv[3] || path.join(__dirname, '..', '..', 'Կուրսային պաշտպանություն.txt');
        
        // Преобразование относительных путей в абсолютные
        const absolutePdfPath = path.isAbsolute(pdfPath) ? pdfPath : path.resolve(pdfPath);
        const absoluteOutputPath = path.isAbsolute(outputPath) ? outputPath : path.resolve(outputPath);
        
        console.log('🚀 Начало извлечения текста из PDF...\n');
        
        // Извлечение текста
        const text = await extractTextFromPDF(absolutePdfPath);
        
        // Сохранение в файл
        saveTextToFile(text, absoluteOutputPath);
        
        console.log('\n✨ Готово! Теперь можно читать PDF через текстовый файл.');
        console.log(`📝 Файл сохранен: ${absoluteOutputPath}`);
        
    } catch (error) {
        console.error('\n💥 Критическая ошибка:', error.message);
        process.exit(1);
    }
}

// Запуск скрипта
main();

