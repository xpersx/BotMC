import tseslint from 'typescript-eslint';
export default tseslint.config({ignores:['build/**','dist/**','src-tauri/**']},...tseslint.configs.recommended,{rules:{'@typescript-eslint/no-explicit-any':'error'}});
