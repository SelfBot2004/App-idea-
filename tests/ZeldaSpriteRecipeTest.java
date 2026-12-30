package uk.nightshift.arcade;

import java.io.*;
import java.nio.file.*;
import java.util.Arrays;

/** Synthetic planar/overlap regression and optional private exact local cartridge proof. */
public final class ZeldaSpriteRecipeTest {
 private static int checks;
 private static void check(boolean ok){if(!ok)throw new AssertionError("Zelda check "+checks);checks++;}
 public static void main(String[] args)throws Exception{
  byte[] body=new byte[576],head=new byte[576],out=new byte[16*24];
  body[0]=(byte)0xc0;body[33]=(byte)0x80;body[512+16]=(byte)0x80;body[544+17]=(byte)0x80;
  RomSpriteRecipes.zeldaPiece(body,0,out,8);
  check(out[8*16]==1&&out[8*16+1]==1&&out[8*16+8]==2&&out[16*16]==4&&out[16*16+8]==8);
  head[512+1]=(byte)0x80; // overlap one body pixel, preserve adjacent transparent hole
  RomSpriteRecipes.zeldaPiece(head,0,out,0);
  check(out[8*16]==2&&out[8*16+1]==1&&out[8*16+8]==2);
  check(out[16*16]==4&&out[16*16+8]==8);
  for(int[] v:new int[][]{{-1,0},{1,0},{0,-1},{0,9}}){
   try{RomSpriteRecipes.zeldaPiece(head,v[0],out,v[1]);throw new AssertionError("bounds accepted");}
   catch(IllegalArgumentException e){checks++;}
  }
  check(RomSpriteRecipes.sprite(new ByteArrayInputStream(new byte[1048576]),1048576)==null);
  if(args.length>0){
   byte[] rom=Files.readAllBytes(Paths.get(args[0]));
   check(rom.length==1048576);
   check("66871d66be19ad2c34c927d6b14cd8eb6fc3181965b6e517cb361f7316009cfb".equals(RomSpriteRecipes.sha256(rom)));
   RomSpriteRecipes.Sprite s=RomSpriteRecipes.sprite(new ByteArrayInputStream(rom),rom.length);
   check(s!=null&&s.width==16&&s.height==24&&s.label.equals("Link · The Legend of Zelda: A Link to the Past")&&s.palette.equals("SNES-RGB5"));
   check("26b31c125561d7d729ccb5809e561d085a47662b897dce6f7d3cec3ed281407c".equals(RomSpriteRecipes.sha256(s.pixels)));
   check("1f2e1dd8c6d77333e720f0b1a55db88cb86dea6dd7a30da6cfe076ba00976c29".equals(RomSpriteRecipes.sha256(s.rgb)));
   int opaque=0;for(byte x:s.pixels)if(x!=0)opaque++;check(opaque==271);
   check(Arrays.equals(s.pixels,RomSpriteRecipes.sprite(new ByteArrayInputStream(rom)).pixels));
   rom[0x200]^=1;check(RomSpriteRecipes.sprite(new ByteArrayInputStream(rom),rom.length)==null);rom[0x200]^=1;
   check(RomSpriteRecipes.sprite(new ByteArrayInputStream(Arrays.copyOf(rom,rom.length+1)))==null);
  }
  System.out.println("NIGHTSHIFT_ZELDA_SPRITE_RECIPE_PASS "+checks+" checks"+(args.length>0?" including exact user ROM":" synthetic only"));
 }
}
