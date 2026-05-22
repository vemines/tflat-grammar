const fs = require('fs');
const path = require('path');
const CleanCSS = require('clean-css');
const Terser = require('terser');
const { minify } = require('html-minifier');

const SRC_DIR = __dirname;
const DIST_DIR = path.join(__dirname, 'docs');

// Setup clean docs folder
if (fs.existsSync(DIST_DIR)) {
  fs.rmSync(DIST_DIR, { recursive: true, force: true });
}
fs.mkdirSync(DIST_DIR);

async function run() {
  const fileStats = [];

  // Helper to format bytes to KB
  const toKB = (bytes) => (bytes / 1024).toFixed(2);

  // Helper to process a file
  async function processFile(filename, minifierFn) {
    const srcPath = path.join(SRC_DIR, filename);
    const destPath = path.join(DIST_DIR, filename);

    if (!fs.existsSync(srcPath)) {
      return;
    }

    const originalContent = fs.readFileSync(srcPath, 'utf8');
    const originalSize = Buffer.byteLength(originalContent, 'utf8');

    try {
      const minifiedContent = await minifierFn(originalContent);
      const minifiedSize = Buffer.byteLength(minifiedContent, 'utf8');
      
      // Ensure target directory exists for output
      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      fs.writeFileSync(destPath, minifiedContent, 'utf8');

      const savedBytes = originalSize - minifiedSize;
      const reduction = ((savedBytes / originalSize) * 100).toFixed(1);

      fileStats.push({
        filename,
        originalSize,
        minifiedSize,
        reduction
      });
    } catch (err) {
      console.error(`Error minifying ${filename}:`, err);
    }
  }

  // 1. Minify CSS
  const cleanCSSInstance = new CleanCSS({ level: 1 });
  await processFile('styles.css', (content) => {
    const result = cleanCSSInstance.minify(content);
    if (result.errors.length) {
      throw new Error(result.errors.join(', '));
    }
    return result.styles;
  });

  // 2. Minify JS
  await processFile('script.js', async (content) => {
    const result = await Terser.minify(content);
    if (result.error) {
      throw result.error;
    }
    return result.code;
  });

  // 3. Minify HTML files (index.html, and 1.html through 50.html)
  const htmlFiles = ['index.html'];
  for (let i = 1; i <= 50; i++) {
    htmlFiles.push(`${i}.html`);
  }

  const htmlMinifyOptions = {
    collapseWhitespace: true,
    removeComments: true,
    minifyJS: true,
    minifyCSS: true,
    removeAttributeQuotes: false,
    collapseBooleanAttributes: true,
    removeRedundantAttributes: true,
    useShortDoctype: true,
    removeEmptyAttributes: true,
    removeOptionalTags: false
  };

  for (const htmlFile of htmlFiles) {
    await processFile(htmlFile, (content) => {
      return minify(content, htmlMinifyOptions);
    });
  }

  // Print results
  console.log('\n--- Minification Build Results ---');
  console.log(
    String('File').padEnd(20) + 
    String('Original Size').padStart(15) + 
    String('Minified Size').padStart(15) + 
    String('Reduction %').padStart(15)
  );
  console.log('-'.repeat(65));

  let totalOriginal = 0;
  let totalMinified = 0;

  for (const stat of fileStats) {
    totalOriginal += stat.originalSize;
    totalMinified += stat.minifiedSize;
    console.log(
      stat.filename.padEnd(20) +
      `${toKB(stat.originalSize)} KB`.padStart(15) +
      `${toKB(stat.minifiedSize)} KB`.padStart(15) +
      `${stat.reduction}%`.padStart(15)
    );
  }

  const totalSaved = totalOriginal - totalMinified;
  const overallReduction = ((totalSaved / totalOriginal) * 100).toFixed(1);

  console.log('='.repeat(65));
  console.log(
    'TOTAL'.padEnd(20) +
    `${toKB(totalOriginal)} KB`.padStart(15) +
    `${toKB(totalMinified)} KB`.padStart(15) +
    `${overallReduction}%`.padStart(15)
  );
  console.log(`Saved: ${toKB(totalSaved)} KB\n`);
}

run().catch(console.error);
