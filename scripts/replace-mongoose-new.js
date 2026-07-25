const fs = require('fs');
const path = require('path');

function walk(dir, callback) {
    fs.readdirSync(dir).forEach(f => {
        const dirPath = path.join(dir, f);
        const isDirectory = fs.statSync(dirPath).isDirectory();
        isDirectory ? walk(dirPath, callback) : callback(path.join(dir, f));
    });
}

walk(path.join(__dirname, '..', 'src'), (filePath) => {
    if (filePath.endsWith('.ts')) {
        let content = fs.readFileSync(filePath, 'utf8');
        let modified = false;

        const regex1 = /\{\s*new:\s*true\s*\}/g;
        if (regex1.test(content)) {
            content = content.replace(regex1, "{ returnDocument: 'after' }");
            modified = true;
        }

        const regex2 = /\{\s*new:\s*true\s*,\s*session\s*\}/g;
        if (regex2.test(content)) {
            content = content.replace(regex2, "{ returnDocument: 'after', session }");
            modified = true;
        }

        const regex3 = /\{\s*session\s*,\s*new:\s*true\s*\}/g;
        if (regex3.test(content)) {
            content = content.replace(regex3, "{ session, returnDocument: 'after' }");
            modified = true;
        }

        if (modified) {
            fs.writeFileSync(filePath, content, 'utf8');
            console.log(`Updated ${filePath}`);
        }
    }
});
