import fs from 'fs';
import path from 'path';

const frontendDir = path.resolve('frontend/src');
let hasErrors = false;

function scanDir(dir) {
    if (!fs.existsSync(dir)) return;
    fs.readdirSync(dir, { withFileTypes: true }).forEach(f => {
        const full = path.join(dir, f.name);
        if (f.isDirectory()) {
            scanDir(full);
        } else if (f.name.endsWith('.jsx')) {
            checkFile(full);
        }
    });
}

function checkFile(file) {
    const code = fs.readFileSync(file, 'utf8');
    const imports = new Set(['React']);

    // Capture default, named, and namespace imports
    const importRegex = /import\s+(?:(\w+)|\{([^}]+)\}|(?:\*\s+as\s+(\w+)))\s+from/g;
    let match;
    while ((match = importRegex.exec(code)) !== null) {
        if (match[1]) imports.add(match[1].trim());
        if (match[2]) {
            match[2].split(',').forEach(item => {
                const parts = item.trim().split(/\s+as\s+/);
                const id = (parts[1] || parts[0]).trim();
                if (id) imports.add(id);
            });
        }
        if (match[3]) imports.add(match[3].trim());
    }

    // Capture in-file declared components, functions, variables
    const declRegex = /(?:const|let|var|function|class)\s+([A-Za-z0-9_$]+)/g;
    while ((match = declRegex.exec(code)) !== null) {
        imports.add(match[1].trim());
    }

    // Check all JSX component tags <Component
    const jsxRegex = /<([A-Z][A-Za-z0-9_]*)/g;
    while ((match = jsxRegex.exec(code)) !== null) {
        const tag = match[1];
        if (!imports.has(tag)) {
            console.error(`[VERIFY ERROR] Undefined JSX Component <${tag}> in ${file}`);
            hasErrors = true;
        }
    }
}

console.log('Validating all JSX components and imports across frontend...');
scanDir(frontendDir);

if (hasErrors) {
    console.error('Validation FAILED: Undefined components found!');
    process.exit(1);
} else {
    console.log('Validation PASSED: All JSX components and icons are properly defined and imported.');
}
