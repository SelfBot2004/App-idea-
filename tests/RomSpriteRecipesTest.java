package uk.nightshift.arcade;

import java.io.*;
import java.nio.file.*;
import java.util.Arrays;

/** Public synthetic regression + optional private user ROM verification (never committed). */
public final class RomSpriteRecipesTest {
 private static int checks=0;
 private static void check(boolean ok){checks++;if(!ok)throw new AssertionError("check "+checks);}
 public static void main(String[] args)throws Exception{
  byte[] source=new byte[17],dest=new byte[16*16];
  source[1]=(byte)0xa0;source[2]=(byte)0x60;
  source[15]=1;source[16]=1;
  RomSpriteRecipes.tile(source,1,dest,16,8,8);
  check(dest[8*16+8]==1);check(dest[8*16+9]==2);check(dest[8*16+10]==3);
  check(dest[8*16+11]==0);check(dest[255]==3);check(dest[0]==0);
  for(int[] p:new int[][]{{-1,0,0},{2,0,0},{1,9,0},{1,0,9}}){
   try{RomSpriteRecipes.tile(source,p[0],dest,16,p[1],p[2]);throw new AssertionError("bounds accepted");}
   catch(IllegalArgumentException e){checks++;}
  }
  for(int size:new int[]{0,65535,65536,65537}){
   byte[] b=new byte[size];check(RomSpriteRecipes.sprite(new ByteArrayInputStream(b))==null);
  }
  if(args.length==1){
   byte[] rom=Files.readAllBytes(Paths.get(args[0]));
   RomSpriteRecipes.Sprite s=RomSpriteRecipes.sprite(new ByteArrayInputStream(rom));
   check(s!=null);check(s.width==16&&s.height==16);check(s.label.startsWith("Mario"));
   check("cbcccef3887e859ce5ac6f9ccb28fccdc2660c2294aa359ca2ac49bffd7db4f4".equals(RomSpriteRecipes.sha256(s.pixels)));
   int[] hist=new int[4];for(byte b:s.pixels)hist[b]++;
   check(Arrays.equals(hist,new int[]{172,26,12,46}));
   ByteArrayInputStream zeroReads=new ByteArrayInputStream(rom){
    boolean zero=true;@Override public synchronized int read(byte[] b,int off,int len){
     zero=!zero;return zero?0:super.read(b,off,Math.min(len,7));
    }
   };
   check(Arrays.equals(s.pixels,RomSpriteRecipes.sprite(zeroReads).pixels));
   byte[] changed=rom.clone();changed[0x200]^=1;
   check(RomSpriteRecipes.sprite(new ByteArrayInputStream(changed))==null);
   check(RomSpriteRecipes.sprite(new ByteArrayInputStream(Arrays.copyOf(rom,rom.length+1)))==null);
  }
  System.out.println("NIGHTSHIFT_ROM_SPRITE_RECIPE_PASS "+checks+" checks"+(args.length==1?" including exact user ROM":" synthetic only"));
 }
}
