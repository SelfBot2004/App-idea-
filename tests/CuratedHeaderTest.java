package uk.nightshift.arcade;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;

public final class CuratedHeaderTest {
 static int checks;
 static void ok(boolean x,String message){checks++;if(!x)throw new AssertionError("check "+checks+": "+message);}
 static void str(byte[] b,int off,String s){byte[] v=s.getBytes(StandardCharsets.US_ASCII);System.arraycopy(v,0,b,off,v.length);}
 static void le16(byte[] b,int off,int n){b[off]=(byte)n;b[off+1]=(byte)(n>>>8);}
 static void le32(byte[] b,int off,long n){for(int i=0;i<4;i++){b[off+i]=(byte)n;n>>>=8;}}
 static void tmr(byte[] b,int off,int region,int size){
  str(b,off,"TMR SEGA");le16(b,off+10,0x1234);b[off+12]=0x12;b[off+13]=0x34;b[off+14]=0x21;b[off+15]=(byte)((region<<4)|size);
 }
 static byte[] sega(int region,int code,int len,int off){byte[] b=new byte[len];tmr(b,off,region,code);return b;}
 static Hub.RomHeader.Match read(byte[] b,long size)throws IOException{return Hub.RomHeader.inspect(Hub.RomHeader.prefix(new ByteArrayInputStream(b)),size);}
 static Hub.RomHeader.Match read(byte[] b)throws IOException{return read(b,b.length);}
 static void unknown(byte[] b,String name)throws IOException{ok(read(b).family.equals("Auto / unknown"),name);}
 static byte[] dsHeader(){
  // Synthetic test only: no Nintendo logo bytes or game executable. Arbitrary
  // pattern exercises CRC validation; this is not a real game or authentic logo.
  byte[] b=new byte[512];str(b,0,"SYNTH DS");str(b,0x0c,"ZZZE");str(b,0x10,"ZZ");b[0x12]=0;b[0x14]=2;
  le32(b,0x20,0x4000);le32(b,0x24,0x02000000);le32(b,0x28,0x02000000);le32(b,0x2c,0x1000);
  le32(b,0x30,0x8000);le32(b,0x34,0x037f8000);le32(b,0x38,0x037f8000);le32(b,0x3c,0x1000);
  le32(b,0x40,0x9000);le32(b,0x44,0x100);le32(b,0x48,0x9100);le32(b,0x4c,0x80);le32(b,0x68,0x9200);
  le32(b,0x80,0x10000);le32(b,0x84,0x4000);
  for(int i=0xc0;i<0x15c;i++)b[i]=(byte)(i*37+19);
  dsCRC(b);return b;
 }
 static void dsCRC(byte[] b){le16(b,0x15c,Hub.RomHeader.crc16(b,0xc0,156));headerCRC(b);}
 static void headerCRC(byte[] b){le16(b,0x15e,Hub.RomHeader.crc16(b,0,0x15e));}
 static Hub.RomHeader.Match ds(byte[] b){return Hub.RomHeader.inspect(b,0x10000);}
 static void unknownDS(byte[] b,String message){ok(ds(b).family.equals("Auto / unknown"),message);}
 static class Counting extends InputStream {
  long count;public int read(){count++;return 0;}
  public int read(byte[] b,int off,int len){Arrays.fill(b,off,off+len,(byte)0);count+=len;return len;}
 }
 public static void main(String[] args)throws Exception {
  int[][] cases={{0xa,8192,0x1ff0},{0xb,16384,0x3ff0},{0xc,32768,0x7ff0},{0xd,49152,0x7ff0},{0xe,65536,0x7ff0},{0xf,131072,0x7ff0},{0,262144,0x7ff0},{1,524288,0x7ff0},{2,1048576,0x7ff0}};
  for(int region=3;region<=7;region++)for(int[] c:cases){
   byte[] b=sega(region,c[0],c[1],c[2]);Hub.RomHeader.Match m=read(b);
   ok(m.family.equals(region<=4?"Master System":"Game Gear"),"system nibble");
   ok(m.region.startsWith(region+" ·"),"region raw label");
   ok(m.detail.contains(c[1]+" bytes"),"nominal size");
   ok(m.product.equals("123421"),"raw product/revision");
   ok(!m.canPreview&&m.status.contains("candidate")&&m.detail.contains("not recomputed"),"not content/authentication");
  }
  byte[] b=sega(4,0xc,32768,0x7ff0);b[0x7ff0]='Z';unknown(b,"marker");
  b=sega(2,0xc,32768,0x7ff0);unknown(b,"region invalid");
  b=sega(4,3,32768,0x7ff0);unknown(b,"unknown size code");
  b=sega(4,0xe,32768,0x7ff0);unknown(b,"truncated nominal size");
  b=sega(4,0xc,32768,0x3ff0);unknown(b,"nonconventional header placement");
  b=sega(4,0xc,32768,0x7ff0);tmr(b,0x1ff0,5,0xa);Hub.RomHeader.Match m=read(b);
  ok(m.family.equals("Auto / unknown")&&m.status.contains("Multiple")&&m.detail.contains("Master System")&&m.detail.contains("Game Gear")&&!m.canPreview,"conflicting conventional headers");
  b=sega(4,0xc,32768,0x7ff0);tmr(b,0x1ff0,4,0xa);ok(read(b).status.contains("Multiple"),"multiple same-family header positions still ambiguous");
  b=sega(7,0xc,65536,0x7ff0);ok(read(b).family.equals("Game Gear"),"understated nominal size accepted");
  // Cross-format ambiguity; valid synthetic LoROM header plus valid Sega header.
  b=sega(4,0xf,131072,0x7ff0);str(b,0x7fc0,"SYNTH SNES");b[0x7fc0+0x15]=0x20;b[0x7fc0+0x17]=7;b[0x7fc0+0x19]=1;le16(b,0x7fc0+0x1c,0xedcb);le16(b,0x7fc0+0x1e,0x1234);le16(b,0x7fc0+0x3c,0x8000);
  m=read(b);ok(m.status.contains("Multiple")&&m.detail.contains("SNES")&&m.detail.contains("Master System"),"cross-platform ambiguity");
  // CRC algorithm reference vector (standard CRC16/MODBUS).
  byte[] ref="123456789".getBytes(StandardCharsets.US_ASCII);ok(Hub.RomHeader.crc16(ref,0,ref.length)==0x4b37,"CRC reference");
  b=dsHeader();m=ds(b);
  ok(m.family.equals("Nintendo DS")&&m.title.equals("SYNTH DS")&&m.product.equals("ZZZE"),"NDS header identity");
  ok(m.region.startsWith("E")&&m.status.contains("CRC")&&!m.canPreview&&m.detail.contains("not authenticated"),"NDS bounded nonauthentic claim");
  b=dsHeader();b[0xc0]^=1;headerCRC(b);unknownDS(b,"bad logo-region CRC");
  b=dsHeader();b[0x15e]^=1;unknownDS(b,"bad header CRC");
  b=dsHeader();b[0x12]=1;headerCRC(b);unknownDS(b,"invalid unit");
  for(int unit:new int[]{0,2,3}){b=dsHeader();b[0x12]=(byte)unit;headerCRC(b);ok(ds(b).family.equals("Nintendo DS"),"valid unit "+unit);}
  b=dsHeader();b[0x14]=14;headerCRC(b);unknownDS(b,"invalid cap");
  b=dsHeader();le32(b,0x20,0x100);headerCRC(b);unknownDS(b,"ARM9 before header");
  b=dsHeader();le32(b,0x2c,0x7fffffffL);headerCRC(b);unknownDS(b,"overflow range");
  b=dsHeader();le32(b,0x30,0x4000);headerCRC(b);unknownDS(b,"overlap code regions");
  b=dsHeader();le32(b,0x24,0x08000000L);headerCRC(b);unknownDS(b,"entry outside load");
  b=dsHeader();le32(b,0x4c,7);headerCRC(b);unknownDS(b,"misaligned FAT size");
  b=dsHeader();le32(b,0x68,0xff00);headerCRC(b);unknownDS(b,"banner out of range");
  b=dsHeader();le32(b,0x80,0x10001);headerCRC(b);unknownDS(b,"declared used exceeds doc");
  b=dsHeader();ok(Hub.RomHeader.inspect(Arrays.copyOf(b,351),0x10000).family.equals("Auto / unknown"),"short header");
  ok(Hub.RomHeader.inspect(b,-1).family.equals("Nintendo DS"),"unknown doc size still candidate");
  b=dsHeader();Arrays.fill(b,0xc0,0x15c,(byte)0);dsCRC(b);unknownDS(b,"constant fake logo rejected");
  for(String name:new String[]{"sample.iso","sample.ISO","sample.cso","sample.pbp","sample.zip","sample.7z","sample.chd","sample.cue"}){
   m=Hub.RomHeader.filenameOnly(name);ok(m!=null&&m.family.equals("Auto / unknown")&&m.status.contains("Unverified")&&!m.canPreview,"extension only "+name);
   ok(Hub.RomHeader.prefixLimit(name)==0,"no prefix requested "+name);
  }
  Counting in=new Counting();ok(Hub.RomHeader.prefix(in,Hub.RomHeader.prefixLimit("sample.nds")).length==512&&in.count==512,"NDS tiny prefix");
  in=new Counting();ok(Hub.RomHeader.prefix(in,Hub.RomHeader.prefixLimit("sample.sms")).length==Hub.RomHeader.LIMIT&&in.count==Hub.RomHeader.LIMIT,"global prefix bounded");
  in=new Counting();ok(Hub.RomHeader.prefix(in,Hub.RomHeader.prefixLimit("sample.zip")).length==0&&in.count==0,"archive no body read");
  ok(Hub.RomHeader.filenameOnly("sample.nds")==null&&Hub.RomHeader.filenameOnly("sample.sfc")==null,"format candidate uses content");
  // Pure revision and JSON-number boundary contract; Android provider itself
  // remains untested on a real device.
  ok(Hub.GrantRevision.normalize(null).equals("1"),"legacy default");
  ok(Hub.GrantRevision.normalize("bad").equals("1"),"invalid default");
  ok(Hub.GrantRevision.next("1").equals("2"),"relink increment");
  String generation=Hub.GrantRevision.initial(null);
  ok(generation.equals("1"),"first-ever document generation");
  String forgottenGeneration=generation;
  generation=Hub.GrantRevision.initial(forgottenGeneration);
  ok(generation.equals("2"),"same stable ID after unlink advances instead of restarting");
  ok(!Hub.GrantRevision.same("content://local/doc",forgottenGeneration,"content://local/doc",generation),"old handoff token invalid after unlink/relink");
  generation=Hub.GrantRevision.next(generation);
  ok(Hub.GrantRevision.initial(generation).equals("4"),"later unlink/relink advances current revision");
  ok(Hub.GrantRevision.next("9999999999999999999999999999999999999999").equals("10000000000000000000000000000000000000000"),"no integer wrap");
  ok(Hub.GrantRevision.same("content://local/doc","1","content://local/doc","1"),"same generation");
  ok(!Hub.GrantRevision.same("content://local/doc","1","content://local/doc","2"),"same URI stale generation");
  ok(!Hub.GrantRevision.same("content://local/doc","1","content://local/other","1"),"different URI");
  ok(Hub.GrantRevision.size(-1)==-1&&Hub.GrantRevision.size(0)==0&&Hub.GrantRevision.size(2048)==2048,"unknown vs exact size");
  ok(Hub.GrantRevision.size(9007199254740991L)==9007199254740991L&&Hub.GrantRevision.size(Long.MAX_VALUE)==-1,"JSON exact integer bound");
  System.out.println("NIGHTSHIFT_CURATED_NATIVE_PASS "+checks+" synthetic Sega/NDS/header ambiguity/size/revision/no-body checks");
 }
}
