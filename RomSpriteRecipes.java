package uk.nightshift.arcade;

import java.io.*;
import java.security.MessageDigest;

/** Exact-content recipes; local, explicit, read-only. Contains no cartridge or artwork bytes. */
public final class RomSpriteRecipes {
 private RomSpriteRecipes() {}
 public static final int MAX_ROM_BYTES = 65536;
 private static final String SML_SHA = "49fbd2f61f953d5ef28cab73e357e524c3009ad19fcf30f6a9ee0ae273be41dc";
 public static final class Sprite {
  public final int width, height;
  public final String label;
  /** Index 0 transparent, 1 gray #999999, 2 gray #555555, 3 black. */
  public final byte[] pixels;
  private Sprite(int width,int height,String label,byte[] pixels){
   this.width=width;this.height=height;this.label=label;this.pixels=pixels;
  }
 }
 private static byte[] exactCandidate(InputStream in)throws IOException{
  byte[] b=new byte[MAX_ROM_BYTES];
  int pos=0;
  while(pos<b.length){
   int n=in.read(b,pos,b.length-pos);
   if(n<0)return null;
   if(n==0){int v=in.read();if(v<0)return null;b[pos++]=(byte)v;}
   else pos+=n;
  }
  if(in.read()!=-1)return null;
  return b;
 }
 static String sha256(byte[] b)throws IOException{
  try{
   byte[] digest=MessageDigest.getInstance("SHA-256").digest(b);
   char[] hex="0123456789abcdef".toCharArray(), out=new char[digest.length*2];
   for(int i=0;i<digest.length;i++){int v=digest[i]&255;out[i*2]=hex[v>>>4];out[i*2+1]=hex[v&15];}
   return new String(out);
  }catch(java.security.NoSuchAlgorithmException e){throw new IOException("SHA-256 unavailable",e);}
 }
 /** Returns null if document length/content differs from the single verified revision.
  * Never guesses based on filename or header. Caller owns stream and document permission.
  */
 public static Sprite sprite(InputStream in)throws IOException{
  if(in==null)throw new IllegalArgumentException("Missing stream");
  byte[] rom=exactCandidate(in);
  if(rom==null || !SML_SHA.equals(sha256(rom)))return null;
  byte[] pixels=new byte[16*16];
  // These four source offsets match actual live OAM tiles in world 1-1.
  // Game Boy 2bpp: alternating low/high plane bytes per row, MSB first.
  tile(rom,0x8032,pixels,16,0,0);
  tile(rom,0x8042,pixels,16,8,0);
  tile(rom,0x8132,pixels,16,0,8);
  tile(rom,0x8142,pixels,16,8,8);
  return new Sprite(16,16,"Mario · Super Mario Land (World) (Rev 1)",pixels);
 }
 static void tile(byte[] source,int offset,byte[] out,int stride,int x,int y){
  if(source==null||out==null||offset<0||offset>source.length-16||stride<8||x<0||x>stride-8||y<0||((long)y+8)*stride>out.length)
   throw new IllegalArgumentException("Invalid tile bounds");
  for(int dy=0;dy<8;dy++){
   int lo=source[offset+2*dy]&255,hi=source[offset+2*dy+1]&255;
   for(int dx=0;dx<8;dx++){
    int bit=7-dx;
    out[(y+dy)*stride+x+dx]=(byte)(((lo>>>bit)&1)|(((hi>>>bit)&1)<<1));
   }
  }
 }
}
