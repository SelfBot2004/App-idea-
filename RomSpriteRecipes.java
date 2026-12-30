package uk.nightshift.arcade;

import java.io.*;
import java.security.MessageDigest;

/** Exact-content recipes; local, explicit, read-only. Contains no cartridge or artwork bytes. */
public final class RomSpriteRecipes {
 private RomSpriteRecipes() {}
 private static final int SML_BYTES=65536, SONIC_BYTES=524288, YELLOW_BYTES=1048576, RYU_BYTES=2621440;
 public static final int MAX_ROM_BYTES=DkSpriteRecipe.ROM_BYTES;
 private static final String RYU_SHA="09083869afdc353da7addea88b191b859f11f79ff655f221cbc581d21d2dd8c3";
 private static final String SML_SHA="49fbd2f61f953d5ef28cab73e357e524c3009ad19fcf30f6a9ee0ae273be41dc";
 private static final String SMW_SHA="0838e531fe22c077528febe14cb3ff7c492f1f5fa8de354192bdff7137c27f5b";
 private static final String SONIC2_SHA="568e5e9557c4c1ef67305fcda429ce503149144e80de6f9aba80e709a8fcde66";
 private static final String SONIC_SHA="46160baa06362c711c9f1a5017cb7371026444936c8af5e93a78996cf32ff2a6";
 private static final String ZELDA_SHA="66871d66be19ad2c34c927d6b14cd8eb6fc3181965b6e517cb361f7316009cfb";
 private static final String KIRBY_SHA="4e095fbbdec4a16b075d7140385ff68b259870ca9e3357f076dfff7f3d1c4a62";
 private static final String YELLOW_SHA="8cbaa499397e4f1a679c992ea9382a2dd7942ab398b48c19829c2d9529de47bf";
 public static final class Sprite {
  public final int width, height;
  public final String label, palette;
  /** Source 2bpp or 4bpp indices. Index zero is transparent; colour recipes include RGB bytes decoded from the exact local ROM palette. */
  public final byte[] pixels, rgb;
  private Sprite(int width,int height,String label,String palette,byte[] pixels){
   this(width,height,label,palette,pixels,null);
  }
  private Sprite(int width,int height,String label,String palette,byte[] pixels,byte[] rgb){
   this.width=width;this.height=height;this.label=label;this.palette=palette;this.pixels=pixels;this.rgb=rgb;
  }
 }
 public static boolean supportsSize(long size){return size==SML_BYTES||size==SONIC_BYTES||size==YELLOW_BYTES||size==PacMan2SpriteRecipe.ROM_BYTES||size==DkSpriteRecipe.ROM_BYTES||size==RYU_BYTES;}
 private static int readUpTo(InputStream in,byte[] b,int pos)throws IOException{
  while(pos<b.length){
   int n=in.read(b,pos,b.length-pos);
   if(n<0)return pos;
   if(n==0){int v=in.read();if(v<0)return pos;b[pos++]=(byte)v;}
   else pos+=n;
  }
  return pos;
 }
 private static byte[] exactCandidate(InputStream in,int size)throws IOException{
  byte[] b=new byte[size];
  return readUpTo(in,b,0)==size&&in.read()==-1?b:null;
 }
 static String sha256(byte[] b)throws IOException{
  try{
   byte[] digest=MessageDigest.getInstance("SHA-256").digest(b);
   char[] hex="0123456789abcdef".toCharArray(), out=new char[digest.length*2];
   for(int i=0;i<digest.length;i++){int v=digest[i]&255;out[i*2]=hex[v>>>4];out[i*2+1]=hex[v&15];}
   return new String(out);
  }catch(java.security.NoSuchAlgorithmException e){throw new IOException("SHA-256 unavailable",e);}
 }
 /** Length and exact SHA guard. Unsupported sizes do not open or read a document. */
 public static Sprite sprite(InputStream in,long size)throws IOException{
  if(in==null)throw new IllegalArgumentException("Missing stream");
  if(!supportsSize(size))return null;
  return extract(exactCandidate(in,(int)size));
 }
 /** Bounded fallback for tests and callers without a provider size. */
 public static Sprite sprite(InputStream in)throws IOException{
  if(in==null)throw new IllegalArgumentException("Missing stream");
  byte[] buffer=new byte[MAX_ROM_BYTES];int n=readUpTo(in,buffer,0);
  if(!supportsSize(n)||(n==MAX_ROM_BYTES&&in.read()!=-1))return null;
  return extract(n==MAX_ROM_BYTES?buffer:java.util.Arrays.copyOf(buffer,n));
 }
 private static Sprite extract(byte[] rom)throws IOException{
  if(rom==null)return null;
  byte[] pixels=new byte[16*16];
  String sha=sha256(rom);
  if(rom.length==RYU_BYTES&&RYU_SHA.equals(sha)){
   // Muted local versus frame 2387: 14 exact OAM objects; all 38 raw SNES tiles
   // match one contiguous VRAM/ROM block. CGRAM palette 4 matches full source words.
   return ryuStanding(rom);
  }
  if(rom.length==SML_BYTES&&SML_SHA.equals(sha)){
   // These four source offsets match actual live OAM tiles in world 1-1.
   tile(rom,0x8032,pixels,16,0,0);tile(rom,0x8042,pixels,16,8,0);
   tile(rom,0x8132,pixels,16,0,8);tile(rom,0x8142,pixels,16,8,8);
   return new Sprite(16,16,"Mario · Super Mario Land (World) (Rev 1)","DMG-E4",pixels);
  }
  if(rom.length==524288&&SMW_SHA.equals(sha)){
   // SMW compressed GFX block, exact source end and output length verified against
   // the live standing small-Mario sprite in Yoshi's Island 2 (OAM 68 and 69).
   byte[] decoded=decodeSmwLz2(rom,0x40000,0x43fc0,23808),mario=new byte[16*32];
   smwPiece(decoded,5120,mario,0);smwPiece(decoded,7232,mario,16);
   return new Sprite(16,32,"Mario · Super Mario World","SNES-RGB5",mario,smwPalette(rom));
  }
  if(rom.length==SONIC_BYTES&&SONIC_SHA.equals(sha)){
   // Green Hill Act 1 standing pose: SAT 10–13 and 17 contiguous VRAM tiles,
   // all matched to a single ROM block. Genesis sprite tiles are column-major.
   byte[] sonic=new byte[32*40];
   mdPiece(rom,0x21afe,sonic,32,0,0,3,1);
   mdPiece(rom,0x21afe+3*32,sonic,32,0,8,4,2);
   mdPiece(rom,0x21afe+11*32,sonic,32,0,24,3,1);
   mdPiece(rom,0x21afe+14*32,sonic,32,8,32,3,1);
   return new Sprite(32,40,"Sonic · Sonic the Hedgehog","MD-RGB3",sonic,mdPalette(rom,0x2388));
  }
  if(rom.length==1048576&&SONIC2_SHA.equals(sha)){
   // Exact supplied ROM, header checksum does not match the recomputation.
   // Muted boot verified Emerald Hill Act 1 standing Sonic alone, SAT 12–16.
   // Five source blocks (18 tiles) uniquely match the loaded VRAM groups.
   byte[] sonic2=new byte[32*48];
   mdPiece(rom,0x504c0,sonic2,32,0,0,1,4);
   mdPiece(rom,0x50700,sonic2,32,8,0,2,2);
   mdPiece(rom,0x505c0,sonic2,32,8,16,2,2);
   mdPiece(rom,0x50640,sonic2,32,8,32,1,2);
   mdPiece(rom,0x50780,sonic2,32,16,32,2,2);
   // Both source palette spans match live CRAM; use the first exact match.
   return new Sprite(32,48,"Sonic · Sonic the Hedgehog 2","MD-RGB3",sonic2,mdPalette(rom,0x28be));
  }
  if(rom.length==1048576&&ZELDA_SHA.equals(sha)){
   // Standing down-facing Link in his house: OAM 105 (body) behind OAM 104
   // (head). Two overlapping 16x16 objects produce a verified 16x24 image.
   byte[] link=new byte[16*24];
   zeldaPiece(rom,0x804c0,link,8);zeldaPiece(rom,0x80040,link,0);
   byte[] paletteWords=new byte[32]; // index zero transparent
   System.arraycopy(rom,0xdd308,paletteWords,2,30);
   return new Sprite(16,24,"Link · The Legend of Zelda: A Link to the Past","SNES-RGB5",link,snesRgb(paletteWords));
  }
  if(rom.length==DkSpriteRecipe.ROM_BYTES&&KIRBY_SHA.equals(sha)){
   // Spring Breeze / Green Greens airborne Kirby: two unique contiguous raw
   // ROM tile groups match nine live VRAM tiles in six OAM pieces. The ROM
   // palette produces all 455 visible nontransparent RGB565 screen pixels.
   return new Sprite(24,24,"Kirby · Kirby Super Star","SNES-RGB5",kirbyPixels(rom),
    snesRgb(java.util.Arrays.copyOfRange(rom,0x467d6,0x467f6)));
  }
  if(rom.length==YELLOW_BYTES&&YELLOW_SHA.equals(sha)){
   // Four unique live OAM tile matches, standing follower after rival battle in Oak's lab.
   // Original DMG object palette D0 (index 0 transparent); no colorized fan rendering.
   tile(rom,0xfe7ef,pixels,16,0,0);tile(rom,0xfe7ff,pixels,16,8,0);
   tile(rom,0xfe80f,pixels,16,0,8);tile(rom,0xfe81f,pixels,16,8,8);
   return new Sprite(16,16,"Pikachu · Pokémon Yellow","DMG-D0",pixels);
  }
  if(rom.length==PacMan2SpriteRecipe.ROM_BYTES){
   PacMan2SpriteRecipe.Data d=PacMan2SpriteRecipe.extract(rom);if(d!=null)return new Sprite(PacMan2SpriteRecipe.WIDTH,PacMan2SpriteRecipe.HEIGHT,PacMan2SpriteRecipe.LABEL,PacMan2SpriteRecipe.PALETTE,d.pixels,d.rgb);
  }
  if(rom.length==DkSpriteRecipe.ROM_BYTES&&DkSpriteRecipe.ROM_SHA.equals(sha)){
   DkSpriteRecipe.Result d=DkSpriteRecipe.extract(rom);if(d!=null)return new Sprite(DkSpriteRecipe.WIDTH,DkSpriteRecipe.HEIGHT,DkSpriteRecipe.LABEL,DkSpriteRecipe.PALETTE,d.pixels,d.rgb);
  }
  return null;
 }
 /** Assemble the observed 3x3 SNES 4bpp raw tile pose without art or ROM bytes. */
 static byte[] kirbyPixels(byte[] rom){
  if(rom==null||rom.length!=DkSpriteRecipe.ROM_BYTES)throw new IllegalArgumentException("Invalid Kirby source length");
  byte[] out=new byte[24*24];
  int a=0x2d60e0,b=0x2e1200;
  kirbyTile4bpp(rom,a,out,0,0);kirbyTile4bpp(rom,a+32,out,8,0);kirbyTile4bpp(rom,a+64,out,16,0);
  kirbyTile4bpp(rom,b,out,0,8);kirbyTile4bpp(rom,b+32,out,8,8);kirbyTile4bpp(rom,b+64,out,16,8);
  kirbyTile4bpp(rom,a+96,out,0,16);kirbyTile4bpp(rom,a+128,out,8,16);kirbyTile4bpp(rom,b+96,out,16,16);
  return out;
 }
 static void kirbyTile4bpp(byte[] src,int at,byte[] dst,int x,int y){
  if(src==null||dst==null||at<0||at>src.length-32||x<0||x>16||y<0||y>16||dst.length!=576)
   throw new IllegalArgumentException("Invalid Kirby tile bounds");
  for(int row=0;row<8;row++)for(int col=0;col<8;col++){
   int bit=7-col;
   int k=((src[at+row*2]>>>bit)&1)|(((src[at+row*2+1]>>>bit)&1)<<1)|(((src[at+16+row*2]>>>bit)&1)<<2)|(((src[at+17+row*2]>>>bit)&1)<<3);
   dst[(y+row)*24+x+col]=(byte)k;
  }
 }
 /** Ryu, local SNES VS battle at Ryu's rooftop stage; verified frame 2387.
  * Exact 38-tile raw source block; no decompression, guessed artwork or stored pixels.
  * OAM positions are relative to the original screen extent (53,115), 40x80,
  * all horizontally flipped. Lower index first sprite has precedence. */
 private static Sprite ryuStanding(byte[] rom){
  int[][] pieces={{32,5,8,37},{8,8,8,36},{16,0,16,14},{24,16,8,35},
   {32,24,8,33},{24,24,8,34},{8,16,16,12},{32,56,8,32},
   {0,48,16,6},{16,48,16,4},{6,32,16,10},{22,32,16,8},{7,64,16,2},{24,64,16,0}};
  byte[] out=new byte[40*80];
  for(int i=pieces.length-1;i>=0;i--){int[] q=pieces[i];snesRyuPiece(rom,0x101f00,out,q[0],q[1],q[2],q[3]);}
  return new Sprite(40,80,"Ryu · Street Fighter II Turbo","SNES-RGB5",out,
   snesRgb(java.util.Arrays.copyOfRange(rom,0xfc5c0,0xfc5e0)));
 }
 /** Exact Ryu raw planar 4bpp tile block (38 tiles); HFlip is set, VFlip clear. */
 static void snesRyuPiece(byte[] source,int start,byte[] out,int x,int y,int d,int tile){
  if(source==null||out==null||start<0||start>source.length-1216||out.length!=40*80||
    (d!=8&&d!=16)||x<0||x>40-d||y<0||y>80-d||tile<0||tile>=38)
   throw new IllegalArgumentException("Invalid Ryu piece bounds");
  int n=d/8;
  for(int j=0;j<n;j++)for(int i=0;i<n;i++){
   int idx=((tile+j*16)&0xf0)|((tile+i)&15);
   if(idx>=38)throw new IllegalArgumentException("Ryu tile outside verified block");
  }
  for(int j=0;j<n;j++)for(int i=0;i<n;i++){
   int idx=((tile+j*16)&0xf0)|((tile+i)&15),at=start+idx*32;
   for(int row=0;row<8;row++)for(int col=0;col<8;col++){
    int bit=7-col,k=((source[at+row*2]>>>bit)&1)|(((source[at+row*2+1]>>>bit)&1)<<1)|
     (((source[at+16+row*2]>>>bit)&1)<<2)|(((source[at+17+row*2]>>>bit)&1)<<3);
    if(k!=0)out[(y+j*8+row)*40+x+d-1-i*8-col]=(byte)k;
   }
  }
 }
 /** Bounded verified LC-LZ2 subset used by the exact SMW cartridge graphics block. */
 static byte[] decodeSmwLz2(byte[] src,int start,int end,int expected)throws IOException{
  if(src==null||start<0||end<=start||end>src.length||end-start>0x3fc0||expected<1||expected>23808)
   throw new IOException("Invalid SMW compressed bounds");
  byte[] out=new byte[expected];int at=start,pos=0;
  while(at<end){
   int c=src[at++]&255;
   if(c==255){if(at!=end||pos!=expected)throw new IOException("SMW terminator or size mismatch");return out;}
   int command=c>>>5,n=(c&31)+1;
   if(command==7){if(at>=end)throw new IOException("Truncated SMW extended command");command=c>>>2&7;n=((c&3)<<8)+(src[at++]&255)+1;}
   if(command>4||n>out.length-pos)throw new IOException("Unsupported SMW command or output overflow");
   int need=command==0?n:(command==1||command==3?1:2);
   if(need>end-at)throw new IOException("Truncated SMW command");
   if(command==0){System.arraycopy(src,at,out,pos,n);at+=n;pos+=n;}
   else if(command==1){byte value=src[at++];java.util.Arrays.fill(out,pos,pos+n,value);pos+=n;}
   else if(command==2){byte a=src[at++],b=src[at++];for(int i=0;i<n;i++)out[pos++]=(i&1)==0?a:b;}
   else if(command==3){int value=src[at++]&255;for(int i=0;i<n;i++)out[pos++]=(byte)(value+i);}
   else{
    int back=(src[at++]&255)<<8|(src[at++]&255);
    if(back>=pos)throw new IOException("Invalid SMW backreference");
    // Forward copy deliberately permits overlapping history as LC-LZ2 does.
    for(int i=0;i<n;i++)out[pos++]=out[back++];
   }
  }
  throw new IOException("Missing SMW compressed terminator");
 }
 /** 16x16 SNES sprite from 2x2 planar 4bpp tiles, row stride 16 tiles, flipped
  * horizontally as the observed OAM entry. */
 static void smwPiece(byte[] src,int offset,byte[] dst,int y){
  if(src==null||dst==null||offset<0||offset>src.length-576||y<0||((long)y+16)*16>dst.length)
   throw new IllegalArgumentException("Invalid SMW piece bounds");
  for(int j=0;j<2;j++)for(int i=0;i<2;i++){
   int at=offset+j*512+i*32;
   for(int row=0;row<8;row++)for(int col=0;col<8;col++){
    int bit=7-col;
    int k=((src[at+row*2]>>>bit)&1)|(((src[at+row*2+1]>>>bit)&1)<<1)|(((src[at+16+row*2]>>>bit)&1)<<2)|(((src[at+17+row*2]>>>bit)&1)<<3);
    dst[(y+j*8+row)*16+15-i*8-col]=(byte)k;
   }
  }
 }
 /** Unflipped SNES 2x2 planar object, 16 tile row stride. Nonzero pixels
  * overlay the previously drawn rear object; transparent source preserves it. */
 static void zeldaPiece(byte[] src,int offset,byte[] dst,int y){
  if(src==null||dst==null||offset<0||offset>src.length-576||y<0||((long)y+16)*16>dst.length)
   throw new IllegalArgumentException("Invalid Zelda piece bounds");
  for(int j=0;j<2;j++)for(int i=0;i<2;i++){
   int at=offset+j*512+i*32;
   for(int row=0;row<8;row++)for(int col=0;col<8;col++){
    int bit=7-col;
    int k=((src[at+row*2]>>>bit)&1)|(((src[at+row*2+1]>>>bit)&1)<<1)|(((src[at+16+row*2]>>>bit)&1)<<2)|(((src[at+17+row*2]>>>bit)&1)<<3);
    if(k!=0)dst[(y+j*8+row)*16+i*8+col]=(byte)k;
   }
  }
 }
 static byte[] snesRgb(byte[] words){
  if(words==null||words.length!=32)throw new IllegalArgumentException("Invalid SNES palette bounds");
  byte[] rgb=new byte[48];
  for(int i=0;i<16;i++){
   int word=(words[2*i]&255)|((words[2*i+1]&255)<<8);
   if((word&0x8000)!=0)throw new IllegalArgumentException("Invalid SNES palette bits");
   int g=word>>>5&31;
   rgb[i*3]=(byte)((word&31)*255/31);
   rgb[i*3+1]=(byte)((g*2+(g>>>4))*255/63);
   rgb[i*3+2]=(byte)((word>>>10&31)*255/31);
  }
  return rgb;
 }
 private static byte[] smwPalette(byte[] rom){
  // Transparent index zero; unique source palette spans matched live CGRAM.
  // This verifies correspondence, not which game instruction loaded the CGRAM.
  byte[] words=new byte[32];
  System.arraycopy(rom,0x357c,words,2,6);
  for(int i=0;i<4;i++)if(words[i+4]!=rom[0x3280+i])throw new IllegalArgumentException("SMW palette overlap differs");
  System.arraycopy(rom,0x3280,words,4,8);
  System.arraycopy(rom,0x32c8,words,12,20);
  return snesRgb(words);
 }
 static void mdPiece(byte[] source,int offset,byte[] out,int stride,int x,int y,int w,int h){
  if(source==null||out==null||w<1||w>4||h<1||h>4||offset<0||offset>source.length-w*h*32||stride<w*8||x<0||x>stride-w*8||y<0||((long)y+h*8)*stride>out.length)
   throw new IllegalArgumentException("Invalid Genesis piece bounds");
  for(int i=0;i<w;i++)for(int j=0;j<h;j++){
   int start=offset+(i*h+j)*32;
   for(int row=0;row<8;row++)for(int col=0;col<8;col++){
    int value=source[start+row*4+col/2]&255;
    out[(y+j*8+row)*stride+x+i*8+col]=(byte)((col%2==0)?value>>>4:value&15);
   }
  }
 }
 static byte[] mdPalette(byte[] source,int offset){
  if(source==null||offset<0||offset>source.length-32)throw new IllegalArgumentException("Invalid Genesis palette bounds");
  byte[] rgb=new byte[48];
  for(int i=0;i<16;i++){
   int word=((source[offset+i*2]&255)<<8)|(source[offset+i*2+1]&255);
   // Local 0BBB0GGG0RRR0 source, RGB565 quantization of integer 3-bit DAC levels.
   if((word&~0x0eee)!=0)throw new IllegalArgumentException("Invalid Genesis palette bits");
   rgb[i*3]=(byte)(((word>>>1&7)*34>>>3)*255/31);
   rgb[i*3+1]=(byte)(((word>>>5&7)*34>>>2)*255/63);
   rgb[i*3+2]=(byte)(((word>>>9&7)*34>>>3)*255/31);
  }
  return rgb;
 }
 static void tile(byte[] source,int offset,byte[] out,int stride,int x,int y){
  if(source==null||out==null||offset<0||offset>source.length-16||stride<8||x<0||x>stride-8||y<0||((long)y+8)*stride>out.length)
   throw new IllegalArgumentException("Invalid tile bounds");
  // Game Boy 2bpp: alternating low/high plane bytes per row, MSB first.
  for(int dy=0;dy<8;dy++){
   int lo=source[offset+2*dy]&255,hi=source[offset+2*dy+1]&255;
   for(int dx=0;dx<8;dx++){
    int bit=7-dx;
    out[(y+dy)*stride+x+dx]=(byte)(((lo>>>bit)&1)|(((hi>>>bit)&1)<<1));
   }
  }
 }
}
