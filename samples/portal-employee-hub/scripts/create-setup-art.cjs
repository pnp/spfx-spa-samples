const fs = require('node:fs');
const path = require('node:path');
const bytes = [];
const push = (...values) => bytes.push(...values);
const word = n => push(n & 255, n >> 8);
push(...Buffer.from('GIF89a')); word(96); word(96); push(0xf7, 0, 0);
const colors = [[226,232,252],[49,87,188],[133,97,181],[91,139,202],[213,170,69],[196,207,241]];
for (let i=0;i<256;i++) push(...(colors[i] || colors[0]));
push(0x21,0xff,11,...Buffer.from('NETSCAPE2.0'),3,1,0,0,0);
for(let frame=0;frame<8;frame++) {
  push(0x21,0xf9,4,0); word(12); push(0,0,0x2c); word(0); word(0); word(96); word(96); push(0,8);
  const codes=[];
  for(let y=0;y<96;y++) for(let x=0;x<96;x++) {
    let c=0;
    for(let i=0;i<4;i++) {
      const xx=22+(i%2)*30, yy=22+Math.floor(i/2)*30;
      if(x>=xx && x<xx+22 && y>=yy && y<yy+22) c=frame%4===i?i+1:5;
    }
    codes.push(256,c);
  }
  codes.push(257);
  const data=[];let bits=0,buffer=0;
  for(const code of codes) { buffer|=code<<bits;bits+=9;while(bits>=8){data.push(buffer&255);buffer>>>=8;bits-=8;} }
  if(bits) data.push(buffer&255);
  for(let i=0;i<data.length;i+=255){const chunk=data.slice(i,i+255);push(chunk.length,...chunk);} push(0);
}
push(0x3b);
fs.writeFileSync(path.join(__dirname,'..','src','assets','setup.gif'),Buffer.from(bytes));
