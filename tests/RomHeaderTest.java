package uk.nightshift.arcade;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
public final class RomHeaderTest {
 static int checks;
 static void ok(boolean x){checks++;if(!x)throw new AssertionError("check "+checks);}
 static void str(byte[] b,int off,String s){byte[] x=s.getBytes(StandardCharsets.US_ASCII);System.arraycopy(x,0,b,off,x.length);}
 static void le(byte[] b,int off,int n){b[off]=(byte)n;b[off+1]=(byte)(n>>>8);}
 static void be32(byte[] b,int off,long n){for(int i=3;i>=0;i--){b[off+i]=(byte)n;n>>>=8;}}
 static void gbaChecksum(byte[] b){int sum=0x19;for(int i=0xa0;i<=0xbc;i++)sum+=b[i]&255;b[0xbd]=(byte)-sum;}
 static byte[] gba(){byte[] b=new byte[0x10000];str(b,0xa0,"SYNTH GBA");str(b,0xac,"ZZZE");str(b,0xb0,"ZZ");b[0xb2]=(byte)0x96;gbaChecksum(b);return b;}
 static void gbChecksum(byte[] b){int sum=0;for(int i=0x134;i<=0x14c;i++)sum-=1+(b[i]&255);b[0x14d]=(byte)sum;}
 static byte[] gb(boolean color){byte[] b=new byte[32768];str(b,0x134,"SYNTH GB");b[0x143]=(byte)(color?0x80:0);b[0x14a]=1;gbChecksum(b);return b;}
 static byte[] md(){byte[] b=new byte[0x10000];str(b,0x100,"SEGA GENESIS");str(b,0x120,"SYNTH MD DOMESTIC");str(b,0x150,"SYNTH MD INTERNATIONAL");str(b,0x180,"GM ZZ000000-00");str(b,0x1f0,"JUE");be32(b,0x1a4,b.length-1);return b;}
 static void snesHeader(byte[] b,int off,boolean hi){str(b,off,"SYNTH SNES");b[off+0x15]=(byte)(hi?0x21:0x20);b[off+0x17]=7;b[off+0x19]=1;le(b,off+0x1c,0xedcb);le(b,off+0x1e,0x1234);le(b,off+0x3c,0x8000);}
 static byte[] snes(boolean hi,boolean copier){byte[] b=new byte[0x20000+(copier?512:0)];snesHeader(b,(hi?0xffc0:0x7fc0)+(copier?512:0),hi);return b;}
 static byte[] nes(){byte[] b=new byte[16+16384+8192];b[0]='N';b[1]='E';b[2]='S';b[3]=26;b[4]=1;b[5]=1;return b;}
 static Hub.RomHeader.Match read(byte[] b)throws IOException{return Hub.RomHeader.inspect(Hub.RomHeader.prefix(new ByteArrayInputStream(b)),b.length);}
 public static void main(String[] args)throws Exception{
  byte[] b=gba();Hub.RomHeader.Match m=read(b);ok(m.family.equals("Game Boy Advance"));ok(m.title.equals("SYNTH GBA"));ok(m.region.startsWith("E"));ok(!m.canPreview);ok(m.detail.contains("not authenticated"));
  b[0xbd]^=1;ok(read(b).family.equals("Auto / unknown"));b=gba();b[0xb2]=0;gbaChecksum(b);ok(read(b).family.equals("Auto / unknown"));
  b=gba();b[0xaf]='P';gbaChecksum(b);ok(read(b).region.startsWith("P"));b[0xaf]='?';gbaChecksum(b);ok(read(b).family.equals("Auto / unknown"));
  b=gb(false);ok(read(b).family.equals("Game Boy"));ok(read(b).title.equals("SYNTH GB"));ok(read(b).region.startsWith("1"));ok(!read(b).canPreview);
  b[0x14d]^=1;ok(read(b).family.equals("Auto / unknown"));b=gb(true);ok(read(b).family.equals("Game Boy Color"));ok(read(Arrays.copyOf(b,1000)).family.equals("Auto / unknown"));
  b=md();m=read(b);ok(m.family.equals("Mega Drive / Genesis"));ok(m.title.equals("SYNTH MD INTERNATIONAL"));ok(m.region.equals("JUE"));ok(!m.canPreview);be32(b,0x1a4,0xfffffff);ok(read(b).family.equals("Auto / unknown"));
  for(boolean hi:new boolean[]{false,true})for(boolean copier:new boolean[]{false,true}){b=snes(hi,copier);m=read(b);ok(m.family.equals("SNES"));ok(m.format.contains(hi?"HiROM":"LoROM"));ok(m.format.contains("copier")==copier);ok(m.status.contains("Heuristic"));ok(!m.canPreview);}
  b=snes(false,false);b[0x7fc0+0x15]=0x23;b[0x7fc0+0x16]=0x35;m=read(b);ok(m.family.equals("SNES"));ok(m.format.contains("map 23/type 35"));ok(!m.canPreview);b[0x7fc0+0x16]=0x34;ok(read(b).family.equals("Auto / unknown"));
  b=snes(false,false);snesHeader(b,0xffc0,true);m=read(b);ok(m.status.contains("Multiple"));ok(!m.canPreview);
  b=snes(false,false);b[0x7fc0+0x1e]^=1;ok(read(b).family.equals("Auto / unknown"));
  b=nes();m=read(b);ok(m.family.equals("NES"));ok(m.canPreview);b[5]=0;ok(!read(b).canPreview);b=nes();b[7]=8;ok(!read(b).canPreview);b=nes();ok(!read(Arrays.copyOf(b,1000)).canPreview);
  ok(read(new byte[]{'P','K',3,4}).format.contains("ZIP"));ok(read(new byte[]{0x37,0x7a,(byte)0xbc,(byte)0xaf,0x27,0x1c}).format.contains("7z"));
  ok(read(new byte[0]).family.equals("Auto / unknown"));
  ok(Hub.RomHeader.prefix(new ByteArrayInputStream(new byte[90000])).length==Hub.RomHeader.LIMIT);
  System.out.println("NIGHTSHIFT_HEADER_PASS "+checks+" exact synthetic header/ambiguity/size/capability checks");
 }
}
