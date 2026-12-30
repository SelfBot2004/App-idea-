package uk.nightshift.arcade;

/** Local exact-cartridge recipe. No cartridge, palette or sprite bytes embedded. */
public final class DkSpriteRecipe {
 private DkSpriteRecipe() {}
 public static final int ROM_BYTES=4194304;
 public static final String ROM_SHA="628147468c3539283197f58f03b94df49758a332831857481ea9cc31645f0527";
 public static final int WIDTH=38,HEIGHT=40;
 public static final String LABEL="Donkey Kong · Donkey Kong Country",PALETTE="SNES-RGB5";
 public static final class Result {
  public final byte[] pixels,rgb;
  private Result(byte[] p,byte[] c){pixels=p;rgb=c;}
 }
 /** Caller must already have read the bounded, exact-length local document.
  * The full-content guard rejects other titles and every modified revision. */
 public static Result extract(byte[] rom)throws java.io.IOException{
  if(rom==null||rom.length!=ROM_BYTES||!ROM_SHA.equals(sha256(rom)))return null;
  return new Result(compose(rom,0x18e350),palette(rom,0x39b785));
 }
 static String sha256(byte[] b)throws java.io.IOException{
  try{
   byte[] digest=java.security.MessageDigest.getInstance("SHA-256").digest(b);
   char[] hex="0123456789abcdef".toCharArray(),out=new char[digest.length*2];
   for(int i=0;i<digest.length;i++){int v=digest[i]&255;out[i*2]=hex[v>>>4];out[i*2+1]=hex[v&15];}
   return new String(out);
  }catch(java.security.NoSuchAlgorithmException e){throw new java.io.IOException("SHA-256 unavailable",e);}
 }
 /** Compose the observed Jungle Hijinxs OAM 0–10 frame. Exact twenty source
  * tiles occupy fourteen first-row and six second-row entries. No flips.
  * Overlapping lower OAM indices win; transparent index zero does not erase. */
 static byte[] compose(byte[] src,int offset){
  if(src==null||offset<0||offset>src.length-640)throw new IllegalArgumentException("Invalid DK source bounds");
  byte[] out=new byte[WIDTH*HEIGHT];
  int[][] pieces={{0,14,0,16},{22,8,2,16},{17,24,4,16},{6,6,6,8},{14,17,7,8},
   {22,0,8,8},{2,30,9,8},{29,0,10,8},{10,30,11,8},{14,9,12,8},{14,1,13,8}};
  for(int n=pieces.length-1;n>=0;n--){
   int[] piece=pieces[n];int x=piece[0],y=piece[1],tile=piece[2],w=piece[3]/8;
   for(int j=0;j<w;j++)for(int i=0;i<w;i++){
    int at=offset+(tile+i+j*14)*32;
    for(int row=0;row<8;row++)for(int col=0;col<8;col++){
     int bit=7-col;
     int value=((src[at+row*2]>>>bit)&1)|(((src[at+row*2+1]>>>bit)&1)<<1)
      |(((src[at+row*2+16]>>>bit)&1)<<2)|(((src[at+row*2+17]>>>bit)&1)<<3);
     if(value!=0)out[(y+j*8+row)*WIDTH+x+i*8+col]=(byte)value;
    }
   }
  }
  return out;
 }
 /** Fifteen opaque palette words byte-match the live CGRAM in eight separate
  * local source locations; choose the first exact match. Index zero is
  * transparent and RGB zero. No claim about what instruction loaded CGRAM. */
 static byte[] palette(byte[] src,int offset){
  if(src==null||offset<0||offset>src.length-30)throw new IllegalArgumentException("Invalid DK palette bounds");
  byte[] rgb=new byte[48];
  for(int i=1;i<16;i++){
   int at=offset+(i-1)*2,word=(src[at]&255)|((src[at+1]&255)<<8);
   if((word&0x8000)!=0)throw new IllegalArgumentException("Invalid DK palette bits");
   int g=word>>>5&31;
   rgb[i*3]=(byte)((word&31)*255/31);rgb[i*3+1]=(byte)((g*2+(g>>>4))*255/63);rgb[i*3+2]=(byte)((word>>>10&31)*255/31);
  }
  return rgb;
 }
}
