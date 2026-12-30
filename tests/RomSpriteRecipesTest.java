package uk.nightshift.arcade;

import java.io.*;
import java.nio.file.*;
import java.util.Arrays;

/** Public synthetic regression + optional private user ROM verification (never committed). */
public final class RomSpriteRecipesTest {
 private static int checks=0;
 private static void check(boolean ok){checks++;if(!ok)throw new AssertionError("check "+checks);}
 private static byte[] bytes(int... values){byte[] b=new byte[values.length];for(int i=0;i<values.length;i++)b[i]=(byte)values[i];return b;}
 private static void rejectedLz(int expected,int... values){
  byte[] b=bytes(values);try{RomSpriteRecipes.decodeSmwLz2(b,0,b.length,expected);throw new AssertionError("invalid LZ accepted");}catch(IOException e){checks++;}
 }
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
  // Pure synthetic LC-LZ2 command stream: literal, byte fill, alternating, increment, overlapping absolute copy.
  byte[] lz=bytes(1,7,8,0x22,9,0x43,10,11,0x61,254,0x83,0,9,0xff);
  check(Arrays.equals(RomSpriteRecipes.decodeSmwLz2(lz,0,lz.length,15),bytes(7,8,9,9,9,10,11,10,11,254,255,254,255,254,255)));
  byte[] lzLong=bytes(0xe4,32,6,255),longWanted=new byte[33];Arrays.fill(longWanted,(byte)6);
  check(Arrays.equals(RomSpriteRecipes.decodeSmwLz2(lzLong,0,lzLong.length,33),longWanted));
  rejectedLz(1,0);rejectedLz(1,0xe4);rejectedLz(1,0x21,7,255);rejectedLz(1,0xa0,255);
  rejectedLz(1,0x80,0,0,255);rejectedLz(2,0,7,255);rejectedLz(1,0,7);
  rejectedLz(1,0,7,255,0);rejectedLz(1,0x40,7);rejectedLz(0,255);rejectedLz(23809,255);
  byte[] sn=new byte[576],snOut=new byte[512];sn[0]=(byte)0x80;sn[33]=(byte)0x80;sn[512+16]=(byte)0x80;sn[544+17]=(byte)0x80;
  RomSpriteRecipes.smwPiece(sn,0,snOut,16);
  check(snOut[16*16+15]==1&&snOut[16*16+7]==2&&snOut[24*16+15]==4&&snOut[24*16+7]==8);
  try{RomSpriteRecipes.smwPiece(sn,1,snOut,0);throw new AssertionError("SMW source bounds accepted");}catch(IllegalArgumentException e){checks++;}
  byte[] snpal=new byte[32];snpal[2]=(byte)0xff;snpal[3]=0x7f;
  byte[] snrgb=RomSpriteRecipes.snesRgb(snpal);check((snrgb[3]&255)==255&&(snrgb[4]&255)==255&&(snrgb[5]&255)==255);
  snpal[3]=(byte)0x80;try{RomSpriteRecipes.snesRgb(snpal);throw new AssertionError("SNES palette high bit accepted");}catch(IllegalArgumentException e){checks++;}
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
   boolean sonic2=RomSpriteRecipes.sha256(rom).equals("568e5e9557c4c1ef67305fcda429ce503149144e80de6f9aba80e709a8fcde66"),yellow=rom.length==1048576&&!sonic2,smw=RomSpriteRecipes.sha256(rom).equals("0838e531fe22c077528febe14cb3ff7c492f1f5fa8de354192bdff7137c27f5b"),sonic=rom.length==524288&&!smw;
   RomSpriteRecipes.Sprite s=RomSpriteRecipes.sprite(new ByteArrayInputStream(rom));
   check(s!=null);check(s.width==(sonic||sonic2?32:16)&&s.height==(sonic2?48:sonic?40:smw?32:16));check(s.label.startsWith(sonic||sonic2?"Sonic":yellow?"Pikachu":"Mario"));check(s.palette.equals(sonic||sonic2?"MD-RGB3":smw?"SNES-RGB5":yellow?"DMG-D0":"DMG-E4"));
   check((sonic2?"fce9e4af4e87ccb0207a344c2842c24369c78aa3c7722ab40d0edacbff76e169":smw?"430f1478c7348afe6bc4a42a86eb0755f25c9ea24984d004c946a77dbfe688d9":sonic?"d20e9b28c53b1ffa18d70b9bb3d98a654ffce953e39ae6ad3f39ca0a00df4abe":yellow?"57f9b4d7b9f782425108bf93d8c98324a65edace9ed8bad5f44eb31320bbd9e8":"cbcccef3887e859ce5ac6f9ccb28fccdc2660c2294aa359ca2ac49bffd7db4f4").equals(RomSpriteRecipes.sha256(s.pixels)));
   int[] hist=new int[sonic||sonic2||smw?16:4];for(byte b:s.pixels)hist[b]++;
   check(Arrays.equals(hist,sonic2?new int[]{953,68,108,49,68,24,46,11,23,21,48,45,20,52,0,0}:smw?new int[]{315,14,55,29,1,4,18,0,19,8,7,9,6,11,16,0}:sonic?new int[]{688,50,135,100,59,20,38,5,39,12,45,35,17,30,7,0}:yellow?new int[]{129,65,0,62}:new int[]{172,26,12,46}));
   if(sonic2)check("80b9dab9180933029727da1607454e80ff356dfa6b56a306ac4cc662d4c773c6".equals(RomSpriteRecipes.sha256(s.rgb)));else if(sonic)check("c1e554996167e921386638f511ed4532c628384b0c732ddef535b2bf5fbe9111".equals(RomSpriteRecipes.sha256(s.rgb)));else if(smw)check("fa063e34360b464ccd941c807045db616ee0fbc87b7fa5048a6b1ba5bc8752fb".equals(RomSpriteRecipes.sha256(s.rgb)));else check(s.rgb==null);
   check(Arrays.equals(s.pixels,RomSpriteRecipes.sprite(new ByteArrayInputStream(rom),rom.length).pixels));
   check(RomSpriteRecipes.sprite(new ByteArrayInputStream(rom),rom.length==1048576?65536:1048576)==null);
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
