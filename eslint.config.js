import tseslint from 'typescript-eslint'
import reactHooks from 'eslint-plugin-react-hooks'

export default [
  {ignores:['dist/**','dist-server/**','dist-ssr/**','node_modules/**']},
  {
    files:['src/**/*.{ts,tsx}','server/**/*.ts','api/**/*.ts','scripts/**/*.ts'],
    languageOptions:{parser:tseslint.parser,parserOptions:{ecmaVersion:'latest',sourceType:'module',ecmaFeatures:{jsx:true}}},
    plugins:{'react-hooks':reactHooks},
    rules:{...reactHooks.configs.recommended.rules,'react-hooks/exhaustive-deps':'off'}
  }
]
