package uk.nightshift.arcade;
import java.io.*;
import java.util.Arrays;
public class NesVisualTest {
 static int checks=0;
 static void check(boolean pass){checks++;if(!pass)throw new AssertionError("assertion "+checks);}
 static byte[] fixture(boolean trainer){
  byte[] b=new byte[16+(trainer?512:0)+16384+8192];b[0]='N';b[1]='E';b[2]='S';b[3]=26;b[4]=1;b[5]=1;b[6]=(byte)(trainer?4:0);
  int offset=16+(trainer?512:0)+16384;
  // All-original synthetic two-plane pattern, no copyrighted game data.
  b[offset]=(byte)0xA0;b[offset+8]=(byte)0x60;b[offset+16+7]=(byte)1;b[offset+16+15]=(byte)1;
  b[offset+511*16+7]=(byte)1;b[offset+511*16+15]=(byte)1;
  return b;
 }
 static void fail(byte[] b){try{Hub.NesVisual.pixels(new ByteArrayInputStream(b));throw new AssertionError("unexpected decode");}catch(IOException expected){checks++;}}
 public static void main(String[] args)throws Exception{
  for(boolean trainer:new boolean[]{false,true}){
   byte[] f=fixture(trainer),header=Arrays.copyOf(f,16);
   check(Hub.NesVisual.classic(header));check(Hub.NesVisual.chrStart(header)==16+(trainer?512:0)+16384);
   byte[] pixels=Hub.NesVisual.pixels(new ByteArrayInputStream(f));
   check(pixels.length==32768);check(pixels[0]==1);check(pixels[1]==2);check(pixels[2]==3);check(pixels[3]==0);check(pixels[7*128+15]==3);check(pixels[32767]==3);
   InputStream noSkip=new ByteArrayInputStream(f){public long skip(long n){return 0;}};
   check(Arrays.equals(pixels,Hub.NesVisual.pixels(noSkip)));
   for(byte v:pixels)if(v<0||v>3)throw new AssertionError("colour index");
   checks++;
  }
  byte[] f=fixture(false);f[3]=0;fail(f);f=fixture(false);f[7]=8;fail(f);f=fixture(false);f[4]=0;fail(f);f=fixture(false);f[5]=0;fail(f);
  fail(new byte[15]);fail(Arrays.copyOf(fixture(true),512));fail(Arrays.copyOf(fixture(false),fixture(false).length-1));
  System.out.println("NIGHTSHIFT_NES_FIXTURE_PASS "+checks+" exact header/tile checks");
 }
}
