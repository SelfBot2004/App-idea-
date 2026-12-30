package uk.nightshift.arcade;

import java.io.IOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

/** Reconstructs the observed Pac-Man 2 adventure sprite from an exact user-selected
 * cartridge revision. This source contains offsets and format logic, no art or ROM bytes. */
final class PacMan2SpriteRecipe {
 static final int ROM_BYTES=1572864, WIDTH=32, HEIGHT=32;
 static final String SHA="4cb52ba751c42d9e12ca429e5d657622a370b608002880a997f64de453f0de20";
 static final String LABEL="Pac-Man · Pac-Man 2: The New Adventures", PALETTE="SNES-RGB5";
 static final class Data{
  final byte[] pixels,rgb;
  Data(byte[] pixels,byte[] rgb){this.pixels=pixels;this.rgb=rgb;}
 }
 static String sha256(byte[] bytes)throws IOException{
  try{
   byte[] hash=MessageDigest.getInstance("SHA-256").digest(bytes);
   char[] digits="0123456789abcdef".toCharArray(),out=new char[64];
   for(int i=0;i<hash.length;i++){int v=hash[i]&255;out[i*2]=digits[v>>>4];out[i*2+1]=digits[v&15];}
   return new String(out);
  }catch(NoSuchAlgorithmException e){throw new IOException("SHA-256 unavailable",e);}
 }
 static Data extract(byte[] rom)throws IOException{
  if(rom==null||rom.length!=ROM_BYTES||!SHA.equals(sha256(rom)))return null;
  return new Data(compose(rom),palette(rom));
 }
 /** 16/32-pixel SNES 4bpp OAM pieces, each with 16 tile row-stride. */
 static void piece(byte[] source,int offset,byte[] dst,int x,int y,int tilesWide,int tilesHigh){
  if(source==null||dst==null||dst.length!=WIDTH*HEIGHT||tilesWide<1||tilesWide>4||tilesHigh<1||tilesHigh>4||
    offset<0||(long)offset+(tilesHigh-1)*512L+tilesWide*32L>source.length||
    x<0||y<0||x>WIDTH-tilesWide*8||y>HEIGHT-tilesHigh*8)
   throw new IllegalArgumentException("Invalid Pac-Man 2 sprite piece bounds");
  for(int ty=0;ty<tilesHigh;ty++)for(int tx=0;tx<tilesWide;tx++){
   int at=offset+ty*512+tx*32;
   for(int py=0;py<8;py++)for(int px=0;px<8;px++){
    int bit=7-px;
    int value=((source[at+py*2]>>>bit)&1)|(((source[at+py*2+1]>>>bit)&1)<<1)|
       (((source[at+16+py*2]>>>bit)&1)<<2)|(((source[at+17+py*2]>>>bit)&1)<<3);
    if(value!=0)dst[(y+ty*8+py)*WIDTH+x+tx*8+px]=(byte)value;
   }
  }
 }
 /** Only used after exact length and SHA admission; package-visible for synthetic tests. */
 static byte[] compose(byte[] rom){
  if(rom==null||rom.length!=ROM_BYTES)throw new IllegalArgumentException("Invalid Pac-Man 2 source size");
  byte[] result=new byte[WIDTH*HEIGHT];
  // Actual tutorial standing pose at emulated frame 1600, OAM indexes 4→0.
  // The five same-priority non-flipped objects are composited back to front;
  // values of zero are transparent. All 32 source tiles matched three unique
  // grouped VRAM blocks with 512-byte row strides, and 527 opaque pixels matched.
  piece(rom,0x73800,result,0,0,4,4);
  piece(rom,0xdfac3,result,16,8,2,2);
  piece(rom,0xdfa83,result,0,8,2,2);
  piece(rom,0xdcb43,result,16,16,2,2);
  piece(rom,0xdcb03,result,0,16,2,2);
  return result;
 }
 static byte[] palette(byte[] rom){
  if(rom==null||rom.length!=ROM_BYTES)throw new IllegalArgumentException("Invalid Pac-Man 2 source size");
  // Entire source 16-word little-endian block uniquely matched live CGRAM 240..255.
  byte[] result=new byte[48];int offset=0x858db;
  for(int i=0;i<16;i++){
   int word=(rom[offset+i*2]&255)|((rom[offset+i*2+1]&255)<<8);
   if((word&0x8000)!=0)throw new IllegalArgumentException("Invalid SNES palette word");
   int g=word>>>5&31;
   result[i*3]=(byte)((word&31)*255/31);
   result[i*3+1]=(byte)((g*2+(g>>>4))*255/63);
   result[i*3+2]=(byte)((word>>>10&31)*255/31);
  }
  return result;
 }
}
