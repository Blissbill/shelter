import ts from 'typescript-eslint'
export default [{files:['src/**/*.ts','src/**/*.tsx'],languageOptions:{parser:ts.parser},plugins:{'@typescript-eslint':ts.plugin},rules:{'@typescript-eslint/no-explicit-any':'error','no-eval':'error','no-new-func':'error'}}]
