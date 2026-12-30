package uk.nightshift.arcade;
import java.io.*;
import java.nio.file.*;
import java.util.Arrays;

public final class RyuStandingRecipeTest {
 private static int n=0;
 private static void check(boolean b){n++;if(!b)throw new AssertionError("check "+n);}
 public static void main(String[] args)throws Exception{
  byte[] src=new byte[1216],out=new byte[3200];
  src[0]=(byte)0x80;src[32+1]=(byte)0x80;src[16*32+16]=(byte)0x80;src[17*32+17]=(byte)0x80;
  RomSpriteRecipes.snesRyuPiece(src,0,out,3,4,16,0);
  check(out[4*40+18]==1&&out[4*40+10]==2&&out[12*40+18]==4&&out[12*40+10]==8);
  out[4*40+17]=7;RomSpriteRecipes.snesRyuPiece(src,0,out,3,4,16,0);check(out[4*40+17]==7);
  for(int[] v:new int[][]{{-1,0,0,8,0},{1,0,0,8,0},{0,-1,0,8,0},{0,33,0,8,0},{0,0,73,8,0},{0,0,0,32,0},{0,0,0,16,37},{0,0,0,8,38}}){
   try{RomSpriteRecipes.snesRyuPiece(src,v[0],out,v[1],v[2],v[3],v[4]);throw new AssertionError("bounds admitted");}catch(IllegalArgumentException e){n++;}
  }
  check(RomSpriteRecipes.supportsSize(2621440));
  check(RomSpriteRecipes.sprite(new ByteArrayInputStream(new byte[2621440]),2621440)==null);
  if(args.length!=0){
   byte[] rom=Files.readAllBytes(Paths.get(args[0]));
   check(rom.length==2621440);
   check("09083869afdc353da7addea88b191b859f11f79ff655f221cbc581d21d2dd8c3".equals(RomSpriteRecipes.sha256(rom)));
   RomSpriteRecipes.Sprite s=RomSpriteRecipes.sprite(new ByteArrayInputStream(rom),rom.length);
   check(s!=null&&s.width==40&&s.height==80&&s.palette.equals("SNES-RGB5")&&s.label.equals("Ryu · Street Fighter II Turbo"));
   check("ca7576ea32e69d72d2183a18fe40e53115767bfa864dc01ed4a030709b6f5966".equals(RomSpriteRecipes.sha256(s.pixels)));
   check("4c8390a38fa07eaadc5d44e465a424caf327d966748ac83f1cd6444597b3f176".equals(RomSpriteRecipes.sha256(s.rgb)));
   int[] hist=new int[16];for(byte b:s.pixels)hist[b]++;
   check(Arrays.equals(hist,new int[]{1555,56,53,59,85,113,106,10,166,206,185,159,126,165,9,147}));
   check(Arrays.equals(s.pixels,RomSpriteRecipes.sprite(new ByteArrayInputStream(rom)).pixels));
   byte[] changed=rom.clone();changed[0x200]^=1;
   check(RomSpriteRecipes.sprite(new ByteArrayInputStream(changed),changed.length)==null);
   check(RomSpriteRecipes.sprite(new ByteArrayInputStream(Arrays.copyOf(rom,rom.length+1)),rom.length)==null);
   check(RomSpriteRecipes.sprite(new ByteArrayInputStream(Arrays.copyOf(rom,rom.length-1)),rom.length)==null);
   check(RomSpriteRecipes.sprite(new ByteArrayInputStream(rom),1048576)==null);
  }
  System.out.println("NIGHTSHIFT_RYU_RECIPE_PASS "+n+" checks"+(args.length!=0?" including exact local user ROM":" synthetic only"));
 }
}
