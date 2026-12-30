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
  for(int size:new int[]{0,65535,65536,65537,1048575,1048576,1048577}){
   byte[] b=new byte[size];check(RomSpriteRecipes.sprite(new ByteArrayInputStream(b))==null);
  }
  check(RomSpriteRecipes.supportsSize(65536));check(RomSpriteRecipes.supportsSize(1048576));
  check(!RomSpriteRecipes.supportsSize(1048577));check(!RomSpriteRecipes.supportsSize(-1));
  check(RomSpriteRecipes.sprite(new InputStream(){public int read(){throw new AssertionError("unsupported size read");}},1048577)==null);
  check(RomSpriteRecipes.sprite(new ByteArrayInputStream(new byte[1048576]),1048576)==null);
  for(String arg:args){
   byte[] rom=Files.readAllBytes(Paths.get(arg));
   boolean yellow=rom.length==1048576;
   RomSpriteRecipes.Sprite s=RomSpriteRecipes.sprite(new ByteArrayInputStream(rom));
   check(s!=null);check(s.width==16&&s.height==16);check(s.label.startsWith(yellow?"Pikachu":"Mario"));check(s.palette.equals(yellow?"DMG-D0":"DMG-E4"));
   check((yellow?"57f9b4d7b9f782425108bf93d8c98324a65edace9ed8bad5f44eb31320bbd9e8":"cbcccef3887e859ce5ac6f9ccb28fccdc2660c2294aa359ca2ac49bffd7db4f4").equals(RomSpriteRecipes.sha256(s.pixels)));
   int[] hist=new int[4];for(byte b:s.pixels)hist[b]++;
   check(Arrays.equals(hist,yellow?new int[]{129,65,0,62}:new int[]{172,26,12,46}));
   check(Arrays.equals(s.pixels,RomSpriteRecipes.sprite(new ByteArrayInputStream(rom),rom.length).pixels));
   check(RomSpriteRecipes.sprite(new ByteArrayInputStream(rom),yellow?65536:1048576)==null);
   ByteArrayInputStream zeroReads=new ByteArrayInputStream(rom){
    boolean zero=true;@Override public synchronized int read(byte[] b,int off,int len){
     zero=!zero;return zero?0:super.read(b,off,Math.min(len,7));
    }
   };
   check(Arrays.equals(s.pixels,RomSpriteRecipes.sprite(zeroReads).pixels));
   byte[] changed=rom.clone();changed[0x200]^=1;
   check(RomSpriteRecipes.sprite(new ByteArrayInputStream(changed))==null);
   check(RomSpriteRecipes.sprite(new ByteArrayInputStream(changed),rom.length)==null);
   check(RomSpriteRecipes.sprite(new ByteArrayInputStream(Arrays.copyOf(rom,rom.length+1)))==null);
  }
  System.out.println("NIGHTSHIFT_ROM_SPRITE_RECIPE_PASS "+checks+" checks"+(args.length>0?" including exact user ROM":" synthetic only"));
 }
}
