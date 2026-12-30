package uk.nightshift.arcade;

import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;

/** The probe requests one byte from a user-selected provider stream; its value is discarded. */
final class DocumentAccessProbe {
 enum Status {
  CHECKING("checking"), OPENED("opened"), EMPTY("empty"), DENIED("denied"),
  UNAVAILABLE("unavailable"), PROVIDER_ERROR("provider_error"), MISSING("missing"),
  STALE("stale"), REVOKED("revoked"), BUSY("busy"), TIMEOUT("timeout"), INVALID("invalid");
  final String code;
  Status(String value){code=value;}
 }
 interface Source {InputStream open() throws IOException;}
 static Status readOne(Source source){
  try(InputStream stream=source.open()){
   if(stream==null)return Status.UNAVAILABLE;
   int first=stream.read(); // Exactly one invocation; do not retain/disclose the byte.
   return first==-1?Status.EMPTY:first>=0&&first<=255?Status.OPENED:Status.PROVIDER_ERROR;
  }catch(SecurityException e){return Status.DENIED;}
   catch(FileNotFoundException e){return Status.UNAVAILABLE;}
   catch(IOException|RuntimeException e){return Status.PROVIDER_ERROR;}
 }
 /** Single active I/O lease, even across Activity recreation. Timeout is not release. */
 static final class Gate {
  static final class Lease {}
  private Lease active;
  synchronized Lease tryAcquire(){
   if(active!=null)return null;
   return active=new Lease();
  }
  synchronized boolean release(Lease lease){
   if(lease==null||lease!=active)return false;
   active=null;return true;
  }
 }
}
