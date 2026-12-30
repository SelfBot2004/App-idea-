package uk.nightshift.arcade;

import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicInteger;

public final class DocumentAccessProbeTest {
 private static int checks=0;
 private static void check(boolean ok,String label){if(!ok)throw new AssertionError(label);checks++;}
 private static final class Fixture extends InputStream{
  final int value;final RuntimeException denied;final IOException io;final IOException closeFailure;
  int reads,closes;
  Fixture(int value,RuntimeException denied,IOException io,IOException closeFailure){this.value=value;this.denied=denied;this.io=io;this.closeFailure=closeFailure;}
  public int read()throws IOException{
   if(++reads>1)throw new AssertionError("read more than one byte");
   if(denied!=null)throw denied;
   if(io!=null)throw io;
   return value;
  }
  public int read(byte[] b,int o,int n){throw new AssertionError("bulk read attempted");}
  public int available(){throw new AssertionError("available attempted");}
  public long skip(long n){throw new AssertionError("skip attempted");}
  public void close()throws IOException{closes++;if(closeFailure!=null)throw closeFailure;}
 }
 private static void classify(Fixture stream,DocumentAccessProbe.Status status,String label){
  AtomicInteger opened=new AtomicInteger();
  DocumentAccessProbe.Status got=DocumentAccessProbe.readOne(()->{opened.incrementAndGet();return stream;});
  check(got==status,label+" status");check(opened.get()==1,label+" opens");check(stream.reads==1,label+" one read");check(stream.closes==1,label+" closed");
 }
 public static void main(String[] args)throws Exception{
  for(int value:new int[]{0,1,127,255})classify(new Fixture(value,null,null,null),DocumentAccessProbe.Status.OPENED,"nonempty");
  classify(new Fixture(-1,null,null,null),DocumentAccessProbe.Status.EMPTY,"empty");
  classify(new Fixture(-2,null,null,null),DocumentAccessProbe.Status.PROVIDER_ERROR,"invalid provider byte");
  classify(new Fixture(256,null,null,null),DocumentAccessProbe.Status.PROVIDER_ERROR,"invalid provider byte");
  classify(new Fixture(1,new SecurityException("private URI"),null,null),DocumentAccessProbe.Status.DENIED,"read permission denied");
  classify(new Fixture(1,null,new IOException("private URI"),null),DocumentAccessProbe.Status.PROVIDER_ERROR,"read failure");
  classify(new Fixture(1,new IllegalStateException("private data"),null,null),DocumentAccessProbe.Status.PROVIDER_ERROR,"provider runtime failure");
  classify(new Fixture(1,null,null,new IOException("private close failure")),DocumentAccessProbe.Status.PROVIDER_ERROR,"close failure");
  check(DocumentAccessProbe.readOne(()->null)==DocumentAccessProbe.Status.UNAVAILABLE,"null provider stream");
  check(DocumentAccessProbe.readOne(()->{throw new FileNotFoundException("private URI");})==DocumentAccessProbe.Status.UNAVAILABLE,"absent/offline provider");
  check(DocumentAccessProbe.readOne(()->{throw new SecurityException("private URI");})==DocumentAccessProbe.Status.DENIED,"open permission denied");
  check(DocumentAccessProbe.readOne(()->{throw new IOException("private detail");})==DocumentAccessProbe.Status.PROVIDER_ERROR,"open IO failure");
  check(DocumentAccessProbe.readOne(()->{throw new IllegalArgumentException("private detail");})==DocumentAccessProbe.Status.PROVIDER_ERROR,"open provider runtime failure");
  for(DocumentAccessProbe.Status s:DocumentAccessProbe.Status.values())check(s.code.matches("[a-z_]+"),"fixed public status, never provider message");
  // Busy gate retains the original lease even if a caller times out or disappears.
  DocumentAccessProbe.Gate gate=new DocumentAccessProbe.Gate();
  DocumentAccessProbe.Gate.Lease original=gate.tryAcquire();
  check(original!=null,"initial lease");check(gate.tryAcquire()==null,"busy while active");
  check(!gate.release(null),"null cannot release");check(!gate.release(new DocumentAccessProbe.Gate.Lease()),"foreign lease cannot release");
  check(gate.tryAcquire()==null,"wrong cancellation cannot unlock");
  check(gate.release(original),"actual worker exit releases");check(!gate.release(original),"duplicate exit rejected");
  DocumentAccessProbe.Gate.Lease next=gate.tryAcquire();
  check(next!=null&&next!=original,"new lease after worker exit");check(!gate.release(original),"stale old completion cannot free new worker");
  check(gate.tryAcquire()==null,"new worker still busy");check(gate.release(next),"new actual exit releases");
  AtomicInteger winners=new AtomicInteger();
  ArrayList<DocumentAccessProbe.Gate.Lease> leases=new ArrayList<>();
  CountDownLatch ready=new CountDownLatch(16),start=new CountDownLatch(1);
  ArrayList<Thread> contenders=new ArrayList<>();
  for(int i=0;i<16;i++){
   Thread t=new Thread(()->{ready.countDown();try{start.await();}catch(InterruptedException e){return;}DocumentAccessProbe.Gate.Lease lease=gate.tryAcquire();if(lease!=null){winners.incrementAndGet();synchronized(leases){leases.add(lease);}}});
   contenders.add(t);t.start();
  }
  ready.await();start.countDown();
  for(Thread t:contenders)t.join(2000);
  check(winners.get()==1&&leases.size()==1,"concurrent calls admit exactly one worker");
  check(gate.release(leases.get(0)),"winning worker can release");
  System.out.println("NIGHTSHIFT_DOCUMENT_ACCESS_NATIVE_PASS "+checks+" bounded byte/close/error mapping and single worker lease assertions");
 }
}
