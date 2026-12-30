package uk.nightshift.arcade;

import java.io.*;
import java.security.MessageDigest;

/** Exact-content recipes; local, explicit, read-only. Contains no cartridge or artwork bytes. */
public final class RomSpriteRecipes {
 private RomSpriteRecipes() {}
 private static final int SML_BYTES=65536, YELLOW_BYTES=1048576;
 public static final int MAX_ROM_BYTES=YELLOW_BYTES;
 private static final String SML_SHA="49fbd2f61f953d5ef28cab73e357e524c3009ad19fcf30f6a9ee0ae273be41dc";
 private static final String YELLOW_SHA="8cbaa499397e4f1a679c992ea9382a2dd7942ab398b48c19829c2d9529de47bf";
 public static final class Sprite {
  public final int width, height;
  public final String label, palette;
  /** Source 2bpp indices. Index zero is transparent. Palette identifies the observed DMG object palette. */
  public final byte[] pixels;
  private Sprite(int width,int height,String label,String palette,byte[] pixels){
   this.width=width;this.height=height;this.label=label;this.palette=palette;this.pixels=pixels;
  }
 }
 public static boolean supportsSize(long size){return size==SML_BYTES||size==YELLOW_BYTES;}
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
  byte[] first=new byte[SML_BYTES];
  if(readUpTo(in,first,0)!=SML_BYTES)return null;
  int extra=in.read();
  if(extra==-1)return extract(first);
  byte[] extended=new byte[YELLOW_BYTES];System.arraycopy(first,0,extended,0,first.length);extended[first.length]=(byte)extra;
  return readUpTo(in,extended,first.length+1)==extended.length&&in.read()==-1?extract(extended):null;
 }
 private static Sprite extract(byte[] rom)throws IOException{
  if(rom==null)return null;
  byte[] pixels=new byte[16*16];
  String sha=sha256(rom);
  if(rom.length==SML_BYTES&&SML_SHA.equals(sha)){
   // These four source offsets match actual live OAM tiles in world 1-1.
   tile(rom,0x8032,pixels,16,0,0);tile(rom,0x8042,pixels,16,8,0);
   tile(rom,0x8132,pixels,16,0,8);tile(rom,0x8142,pixels,16,8,8);
   return new Sprite(16,16,"Mario · Super Mario Land (World) (Rev 1)","DMG-E4",pixels);
  }
  if(rom.length==YELLOW_BYTES&&YELLOW_SHA.equals(sha)){
   // Four unique live OAM tile matches, standing follower after rival battle in Oak's lab.
   // Original DMG object palette D0 (index 0 transparent); no colorized fan rendering.
   tile(rom,0xfe7ef,pixels,16,0,0);tile(rom,0xfe7ff,pixels,16,8,0);
   tile(rom,0xfe80f,pixels,16,0,8);tile(rom,0xfe81f,pixels,16,8,8);
   return new Sprite(16,16,"Pikachu · Pokémon Yellow","DMG-D0",pixels);
  }
  return null;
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
