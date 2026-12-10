// Paths are independent: both previous ordinates reset to zero at each ring or line.
export type Position=[longitude:number,latitude:number];

function assertScale(scale:number){
  if(!Number.isSafeInteger(scale)||scale<=0)throw new RangeError('Invalid coordinate scale');
}

function integerOrdinate(value:number,scale:number){
  const integer=Math.round(value*scale);
  if(!Number.isSafeInteger(integer)||Object.is(integer,-0)||!Object.is(integer/scale,value))throw new RangeError('Coordinate cannot round-trip exactly');
  return integer;
}

export function packPath(path:readonly Position[],scale:number){
  assertScale(scale);
  let x=0,y=0,bytes='';
  const append=(delta:number)=>{
    let unsigned=delta>=0?2*delta:-2*delta-1;
    if(!Number.isSafeInteger(unsigned))throw new RangeError('Coordinate delta exceeds safe integer range');
    while(unsigned>=128){
      bytes+=String.fromCharCode(unsigned%128+128);
      unsigned=Math.floor(unsigned/128);
    }
    bytes+=String.fromCharCode(unsigned);
  };
  for(const position of path){
    if(position.length!==2)throw new RangeError('Expected a two-ordinate position');
    const nextX=integerOrdinate(position[0],scale),nextY=integerOrdinate(position[1],scale);
    append(nextX-x);append(nextY-y);
    x=nextX;y=nextY;
  }
  return btoa(bytes);
}

export function unpackPath(encoded:string,scale:number):Position[]{
  assertScale(scale);
  // atob accepts whitespace and missing padding; require the generated canonical form instead.
  if(encoded.length%4!==0||!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/][AQgw]==|[A-Za-z0-9+/]{2}[AEIMQUYcgkosw048]=)?$/.test(encoded))
    throw new RangeError('Invalid path base64');
  const bytes=atob(encoded);
  let offset=0,x=0,y=0;
  const read=()=>{
    let unsigned=0,factor=1;
    for(let i=0;i<8;i++){
      if(offset===bytes.length)throw new RangeError('Incomplete coordinate varint');
      const byte=bytes.charCodeAt(offset++),digit=byte%128;
      unsigned+=digit*factor;
      if(!Number.isSafeInteger(unsigned))throw new RangeError('Coordinate varint exceeds safe integer range');
      if(byte<128){
        if(i>0&&digit===0)throw new RangeError('Non-canonical coordinate varint');
        return unsigned%2===0?unsigned/2:-(unsigned+1)/2;
      }
      factor*=128;
    }
    throw new RangeError('Coordinate varint exceeds maximum length');
  };
  const positions:Position[]=[];
  while(offset<bytes.length){
    x+=read();y+=read();
    if(!Number.isSafeInteger(x)||!Number.isSafeInteger(y))throw new RangeError('Decoded coordinate exceeds safe integer range');
    positions.push([x/scale,y/scale]);
  }
  return positions;
}
