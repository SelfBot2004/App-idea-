package uk.nightshift.arcade;

import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.Arrays;

public final class PacMan2SpriteRecipeTest{
 private static int checks;
 private static void check(boolean ok,String label){if(!ok)throw new AssertionError(label);checks++;}
 private static void throwsBounds(Runnable r,String label){try{r.run();throw new AssertionError(label);}catch(IllegalArgumentException expected){checks++;}}
 // Synthetic planar tiles only. No user/protected artwork in fixture.
 private static void tile(byte[] rom,int at,int index){
  for(int y=0;y<8;y++){
   rom[at+y*2]=(byte)((index&1)!=0?255:0);
   rom[at+y*2+1]=(byte)((index&2)!=0?255:0);
   rom[at+16+y*2]=(byte)((index&4)!=0?255:0);
   rom[at+17+y*2]=(byte)((index&8)!=0?255:0);
  }
 }
 private static void fillPiece(byte[] rom,int offset,int w,int h,int value){
  for(int y=0;y<h;y++)for(int x=0;x<w;x++)tile(rom,offset+y*512+x*32,value);
 }
 private static int at(byte[] pixels,int x,int y){return pixels[y*32+x]&255;}
 public static void main(String[] args)throws Exception{
  byte[] synthetic=new byte[PacMan2SpriteRecipe.ROM_BYTES];
  check(PacMan2SpriteRecipe.extract(null)==null,"null rejected");
  check(PacMan2SpriteRecipe.extract(new byte[4])==null,"wrong size rejected");
  check(PacMan2SpriteRecipe.extract(synthetic)==null,"same size without exact hash rejected");
  fillPiece(synthetic,0x73800,4,4,1);
  fillPiece(synthetic,0xdfa83,2,2,2);
  fillPiece(synthetic,0xdfac3,2,2,3);
  fillPiece(synthetic,0xdcb03,2,2,4);
  fillPiece(synthetic,0xdcb43,2,2,5);
  // Clear one tile in a front piece; it must reveal the existing underlying object.
  tile(synthetic,0xdcb03,0);
  byte[] out=PacMan2SpriteRecipe.compose(synthetic);
  check(out.length==1024,"32x32 result");
  check(at(out,0,0)==1,"body background");
  check(at(out,15,7)==1,"body bounds");
  check(at(out,0,8)==2&&at(out,15,15)==2,"left hand overlay");
  check(at(out,16,8)==3&&at(out,31,15)==3,"right hand overlay");
  check(at(out,0,16)==2&&at(out,7,23)==2,"transparent front tile retains back hand");
  check(at(out,8,16)==4&&at(out,15,31)==4,"left foot front overlap");
  check(at(out,16,16)==5&&at(out,31,31)==5,"right foot front overlap");
  // Single-bit plane orientation and transparency in synthetic memory.
  byte[] small=new byte[32];byte[] dst=new byte[1024];Arrays.fill(dst,(byte)9);
  small[0]=(byte)128;small[1]=(byte)64;small[16]=(byte)32;small[17]=(byte)16;
  PacMan2SpriteRecipe.piece(small,0,dst,8,8,1,1);
  check(at(dst,8,8)==1&&at(dst,9,8)==2&&at(dst,10,8)==4&&at(dst,11,8)==8,"plane bit order exact");
  check(at(dst,12,8)==9&&at(dst,8,9)==9,"transparent leaves previous data");
  throwsBounds(()->PacMan2SpriteRecipe.piece(small,1,dst,0,0,1,1),"truncated source");
  throwsBounds(()->PacMan2SpriteRecipe.piece(small,0,dst,25,0,1,1),"destination width");
  throwsBounds(()->PacMan2SpriteRecipe.piece(small,0,dst,0,25,1,1),"destination height");
  throwsBounds(()->PacMan2SpriteRecipe.piece(small,0,dst,0,0,0,1),"invalid tile count");
  throwsBounds(()->PacMan2SpriteRecipe.compose(new byte[32]),"wrong source size");
  // Source palette fixture: red, green, blue at the actual decoder offsets.
  int at=0x858db;synthetic[at+2]=31;synthetic[at+4]=(byte)0xe0;synthetic[at+5]=3;synthetic[at+7]=0x7c;
  byte[] rgb=PacMan2SpriteRecipe.palette(synthetic);
  check(rgb.length==48,"16 RGB slots");
  check((rgb[3]&255)==255&&rgb[4]==0&&rgb[5]==0,"red");
  check(rgb[6]==0&&(rgb[7]&255)==255&&rgb[8]==0,"green");
  check(rgb[9]==0&&rgb[10]==0&&(rgb[11]&255)==255,"blue");
  synthetic[at+1]=(byte)0x80;
  throwsBounds(()->PacMan2SpriteRecipe.palette(synthetic),"invalid high palette bit");
  if(args.length==1){
   byte[] authorized=Files.readAllBytes(Paths.get(args[0]));
   PacMan2SpriteRecipe.Data live=PacMan2SpriteRecipe.extract(authorized);
   check(live!=null,"exact authorized local revision accepted");
   check(PacMan2SpriteRecipe.sha256(live.pixels).equals("5bcbb835ced0156e3a565f5b4e07c39914bf3b09f4d2d77e479ec8e048b030d5"),"live-indices proof hash");
   check(PacMan2SpriteRecipe.sha256(live.rgb).equals("f657849e4bb0e32cb8674b0abc222c4cdd6915d5bc773cd469ae34cbf8f8f348"),"live palette proof hash");
   int opaque=0;for(byte value:live.pixels)if(value!=0)opaque++;
   check(opaque==527,"527 opaque screen-matched pixels");
   authorized[0]^=1;check(PacMan2SpriteRecipe.extract(authorized)==null,"single changed byte rejected");
  }
  System.out.println("NIGHTSHIFT_PACMAN2_RECIPE_PASS "+checks+" exact source guard, planar/composite/palette and bounds"+(args.length==1?", authorized local reconstruction matched live proof":"; synthetic only"));
 }
}
