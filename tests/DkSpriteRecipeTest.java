package uk.nightshift.arcade;

import java.nio.file.*;
import java.util.Arrays;

/** Synthetic regression and optional exact supplied cartridge hash proof. */
public final class DkSpriteRecipeTest {
 private static int checks;
 private static void check(boolean v){checks++;if(!v)throw new AssertionError("DK check "+checks);}
 private static int at(byte[] p,int x,int y){return p[y*DkSpriteRecipe.WIDTH+x]&255;}
 public static void main(String[] args)throws Exception{
  byte[] src=new byte[640];
  for(int i=0;i<20;i++){
   int val=1+i%15;
   for(int row=0;row<8;row++)for(int b=0;b<4;b++)
    src[i*32+row*2+(b%2)+16*(b/2)]=(byte)((val&(1<<b))==0?0:255);
  }
  byte[] out=DkSpriteRecipe.compose(src,0);
  check(out.length==38*40);
  check(at(out,0,14)==1&&at(out,8,14)==2&&at(out,0,22)==15&&at(out,8,22)==1);
  check(at(out,22,8)==3&&at(out,30,8)==4&&at(out,22,16)==2&&at(out,30,16)==3);
  check(at(out,17,24)==5&&at(out,25,24)==6&&at(out,17,32)==4&&at(out,25,32)==5);
  check(at(out,14,17)==2&&at(out,16,17)==8); // lower OAM wins overlap
  check(at(out,29,0)==9&&at(out,30,0)==11);
  // Remove one synthetic source pixel in the foreground tile. Underlying
  // paint remains visible: transparent index zero cannot erase a prior tile.
  for(int b=0;b<4;b++)src[32+3*2+(b%2)+16*(b/2)]&=(byte)~2;
  check(at(DkSpriteRecipe.compose(src,0),14,17)==8);
  for(int off:new int[]{-1,1,641}){
   try{DkSpriteRecipe.compose(src,off);throw new AssertionError("bounds accepted");}
   catch(IllegalArgumentException good){checks++;}
  }
  byte[] pal=new byte[30];pal[0]=(byte)0xff;pal[1]=0x7f;
  byte[] rgb=DkSpriteRecipe.palette(pal,0);
  check(rgb.length==48&&rgb[0]==0&&rgb[1]==0&&rgb[2]==0);
  check((rgb[3]&255)==255&&(rgb[4]&255)==255&&(rgb[5]&255)==255);
  try{DkSpriteRecipe.palette(pal,1);throw new AssertionError("palette bounds accepted");}catch(IllegalArgumentException good){checks++;}
  pal[1]=(byte)0x80;try{DkSpriteRecipe.palette(pal,0);throw new AssertionError("palette bits accepted");}catch(IllegalArgumentException good){checks++;}
  check(DkSpriteRecipe.extract(new byte[4194303])==null);
  check(DkSpriteRecipe.extract(new byte[4194304])==null);
  check(DkSpriteRecipe.extract(null)==null);
  for(String arg:args){
   byte[] rom=Files.readAllBytes(Paths.get(arg));
   check(DkSpriteRecipe.ROM_SHA.equals(DkSpriteRecipe.sha256(rom)));
   DkSpriteRecipe.Result sprite=DkSpriteRecipe.extract(rom);check(sprite!=null);
   check(sprite.pixels.length==38*40&&sprite.rgb.length==48);
   check("b1fc2b812b28ad812c6fc61203993acefae84940f4f955df03369e51248481a1".equals(DkSpriteRecipe.sha256(sprite.pixels)));
   check("2bada91c30ea9c1125a9574bee9ca3ca14516cb4921268cc4543d36f050647f1".equals(DkSpriteRecipe.sha256(sprite.rgb)));
   int opaque=0;for(byte b:sprite.pixels)if(b!=0)opaque++;check(opaque==980);
   byte[] changed=rom.clone();changed[0x200]^=1;check(DkSpriteRecipe.extract(changed)==null);
   check(DkSpriteRecipe.extract(Arrays.copyOf(rom,rom.length+1))==null);
  }
  System.out.println("NIGHTSHIFT_DK_SPRITE_RECIPE_PASS "+checks+" checks"+(args.length>0?" including exact user ROM":" synthetic only"));
 }
}
