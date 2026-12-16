import sharp from 'sharp'
import {mkdirSync} from 'node:fs'
mkdirSync('public',{recursive:true})
for(const n of [180,192,512])await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#17191d"/><path d="M256 68 398 160 368 330 256 444 144 330 114 160Z" fill="#702632" stroke="#cfb384" stroke-width="10"/><path d="m256 113 76 145-76 137-76-137Z" fill="#17191d" stroke="#cfb384" stroke-width="8"/><path d="m256 173 29 85-29 71-29-71Z" fill="#e1c798"/></svg>')).resize(n).png().toFile('public/'+(n===180?'apple':'icon'+n)+'.png')
