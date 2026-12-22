import {defineConfig} from 'vite'
export default defineConfig({root:'web',publicDir:false,base:'./',build:{target:'es2022',outDir:'../../docs',emptyOutDir:true}})
