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
  byte[] md=new byte[128],mdOut=new byte[16*16];
  for(int i=0;i<4;i++)Arrays.fill(md,i*32,(i+1)*32,(byte)(((i+1)<<4)|(15-i)));
  RomSpriteRecipes.mdPiece(md,0,mdOut,16,0,0,2,2);
  check(mdOut[0]==1&&mdOut[1]==15&&mdOut[8*16]==2&&mdOut[8*16+1]==14);
  check(mdOut[8]==3&&mdOut[9]==13&&mdOut[8*16+8]==4&&mdOut[8*16+9]==12);
  for(int[] v:new int[][]{{-1,0,0,2,2},{0,1,0,2,2},{0,0,1,2,2},{1,0,0,2,2},{0,0,0,5,1}}){
   try{RomSpriteRecipes.mdPiece(md,v[0],mdOut,16,v[1],v[2],v[3],v[4]);throw new AssertionError("MD bounds accepted");}
   catch(IllegalArgumentException e){checks++;}
  }
  byte[] pal=new byte[32];pal[2]=0x02;pal[3]=0x4e;
  byte[] rgb=RomSpriteRecipes.mdPalette(pal,0);
  check(rgb.length==48);check((rgb[3]&255)==238&&(rgb[4]&255)==68&&(rgb[5]&255)==32);
  pal[0]=0x10;try{RomSpriteRecipes.mdPalette(pal,0);throw new AssertionError("MD palette bits accepted");}catch(IllegalArgumentException e){checks++;}
  for(int size:new int[]{0,65535,65536,65537,524287,524288,524289,1048575,1048576,1048577}){
   byte[] b=new byte[size];check(RomSpriteRecipes.sprite(new ByteArrayInputStream(b))==null);
  }
  check(RomSpriteRecipes.supportsSize(65536));check(RomSpriteRecipes.supportsSize(524288));check(RomSpriteRecipes.supportsSize(1048576));
  check(!RomSpriteRecipes.supportsSize(1048577));check(!RomSpriteRecipes.supportsSize(-1));
  check(RomSpriteRecipes.sprite(new InputStream(){public int read(){throw new AssertionError("unsupported size read");}},1048577)==null);
  check(RomSpriteRecipes.sprite(new ByteArrayInputStream(new byte[1048576]),1048576)==null);
  check(RomSpriteRecipes.sprite(new ByteArrayInputStream(new byte[524288]),524288)==null);
  for(String arg:args){
   byte[] rom=Files.readAllBytes(Paths.get(arg));
   boolean yellow=rom.length==1048576,sonic=rom.length==524288;
   RomSpriteRecipes.Sprite s=RomSpriteRecipes.sprite(new ByteArrayInputStream(rom));
   check(s!=null);check(s.width==(sonic?32:16)&&s.height==(sonic?40:16));check(s.label.startsWith(sonic?"Sonic":yellow?"Pikachu":"Mario"));check(s.palette.equals(sonic?"MD-RGB3":yellow?"DMG-D0":"DMG-E4"));
   check((sonic?"d20e9b28c53b1ffa18d70b9bb3d98a654ffce953e39ae6ad3f39ca0a00df4abe":yellow?"57f9b4d7b9f782425108bf93d8c98324a65edace9ed8bad5f44eb31320bbd9e8":"cbcccef3887e859ce5ac6f9ccb28fccdc2660c2294aa359ca2ac49bffd7db4f4").equals(RomSpriteRecipes.sha256(s.pixels)));
   int[] hist=new int[sonic?16:4];for(byte b:s.pixels)hist[b]++;
   check(Arrays.equals(hist,sonic?new int[]{688,50,135,100,59,20,38,5,39,12,45,35,17,30,7,0}:yellow?new int[]{129,65,0,62}:new int[]{172,26,12,46}));
   if(sonic)check("c1e554996167e921386638f511ed4532c628384b0c732ddef535b2bf5fbe9111".equals(RomSpriteRecipes.sha256(s.rgb)));else check(s.rgb==null);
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
