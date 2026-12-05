/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  testPathIgnorePatterns: ['/node_modules/', '/android/', '/ios/', '/dist/'],
  moduleNameMapper: {
    // O jest-expo resolve a condição "react-native" do pacote, que aponta para o build ESM (.mjs),
    // que o Jest não carrega como CommonJS. Nos testes, usa o build CJS do próprio pacote.
    '^lucide-react-native$':
      '<rootDir>/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js',
  },
};
