package uk.nightshift.arcade;
import java.io.*;
import java.nio.file.*;
import java.util.Arrays;
/** Synthetic tile test and optional exact private ROM proof. No game bytes in fixtures. */
public final class KirbySpriteRecipeTest {
 private static int checks;
 private static void ok(boolean x){checks++;if(!x)throw new AssertionError("check "+checks);}
 private static void constantTile(byte[] b,int at,int idx){
  for(int y=0;y<8;y++)for(int bit=0;bit<4;bit++)if((idx&(1<<bit))!=0)
   b[at+2*y+(bit%2)+16*(bit/2)]=(byte)255;
 }
 public static void main(String[] args)throws Exception{
  byte[] rom=new byte[4194304];
  for(int i=0;i<5;i++)constantTile(rom,0x2d60e0+32*i,i+1);
  for(int i=0;i<4;i++)constantTile(rom,0x2e1200+32*i,i+6);
  byte[] p=RomSpriteRecipes.kirbyPixels(rom);
  int[] order={1,2,3,6,7,8,4,5,9};
  for(int j=0;j<3;j++)for(int i=0;i<3;i++)
   for(int y=0;y<8;y++)for(int x=0;x<8;x++)ok(p[(j*8+y)*24+i*8+x]==order[j*3+i]);
  try{RomSpriteRecipes.kirbyPixels(new byte[4194303]);throw new AssertionError("short recipe accepted");}
  catch(IllegalArgumentException expected){checks++;}
  try{RomSpriteRecipes.kirbyTile4bpp(new byte[31],0,new byte[576],0,0);throw new AssertionError("short tile accepted");}
  catch(IllegalArgumentException expected){checks++;}
  ok(RomSpriteRecipes.supportsSize(4194304));
  ok(RomSpriteRecipes.sprite(new ByteArrayInputStream(rom),rom.length)==null);
  ok(RomSpriteRecipes.sprite(new ByteArrayInputStream(rom))==null);
  ok(RomSpriteRecipes.sprite(new InputStream(){public int read(){throw new AssertionError("unsupported read");}},4194305)==null);
  for(String file:args){
   byte[] exact=Files.readAllBytes(Paths.get(file));
   RomSpriteRecipes.Sprite s=RomSpriteRecipes.sprite(new ByteArrayInputStream(exact),exact.length);
   ok(s!=null&&s.width==24&&s.height==24&&s.label.equals("Kirby · Kirby Super Star")&&s.palette.equals("SNES-RGB5"));
   ok(RomSpriteRecipes.sha256(s.pixels).equals("3be0278d01acdd55919b7d805819881ec5417cb10340b8b896ae24dfbbd62f9a"));
   ok(RomSpriteRecipes.sha256(s.rgb).equals("58fb476c97e6266aad2cf4228471a3bf46dd9d2773cdab46faa831110b1a7a47"));
   int[] h=new int[16];for(byte px:s.pixels)h[px]++;
   ok(Arrays.equals(h,new int[]{121,5,180,61,36,22,29,11,16,6,89,0,0,0,0,0}));
   ok(Arrays.equals(s.pixels,RomSpriteRecipes.sprite(new ByteArrayInputStream(exact)).pixels));
   exact[0]^=1;ok(RomSpriteRecipes.sprite(new ByteArrayInputStream(exact),exact.length)==null);exact[0]^=1;
   ok(RomSpriteRecipes.sprite(new ByteArrayInputStream(Arrays.copyOf(exact,exact.length-1)),exact.length)==null);
   ok(RomSpriteRecipes.sprite(new ByteArrayInputStream(Arrays.copyOf(exact,exact.length+1)))==null);
  }
  System.out.println("KIRBY_EXACT_RECIPE_PASS "+checks+" synthetic"+(args.length>0?" and exact private ROM checks":" checks"));
 }
}
