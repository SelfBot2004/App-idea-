package uk.nightshift.arcade;
import android.app.*;
import android.os.*;
import android.content.*;
import android.content.pm.*;
import android.net.Uri;
import android.database.Cursor;
import android.provider.OpenableColumns;
import android.provider.DocumentsContract;
import android.webkit.*;
import android.view.*;
import android.hardware.input.InputManager;
import org.json.*;
import java.nio.charset.StandardCharsets;
import java.io.*;
import java.security.MessageDigest;
import java.util.*;

public class Hub extends Activity {
 private static final int LINK=1,MEDIA=2,RELINK=3,TREE=4;
 private static final String MIGRATED="_migrated";
 private static final String FORGOTTEN_GRANT_PREFIX="_forgotten_grant_";
 private static final String GENERIC="application/octet-stream";
 private static final String[] SYSTEMS={"Auto / unknown","NES","SNES","Nintendo 64","Game Boy","Game Boy Color","Game Boy Advance","Nintendo DS","Nintendo 3DS","GameCube / Wii","Switch","Master System","Mega Drive / Genesis","Game Gear","Saturn","Dreamcast","PlayStation","PlayStation 2","PSP","Arcade","PC / other"};
 WebView web;
 SharedPreferences games;
 private final Map<String,String> uriIndex=new HashMap<>();
 private volatile boolean scanning;
 private static final DocumentAccessProbe.Gate ACCESS_PROBE_GATE=new DocumentAccessProbe.Gate();
 // Cancellation can contact a provider. Never run it on the UI/JS thread or
 // queue unlimited cancellation work from an unresponsive provider.
 private static final java.util.concurrent.ThreadPoolExecutor ACCESS_CANCEL=new java.util.concurrent.ThreadPoolExecutor(
  0,1,20L,java.util.concurrent.TimeUnit.SECONDS,new java.util.concurrent.SynchronousQueue<Runnable>(),
  r->{Thread t=new Thread(r,"nightshift-document-cancel");t.setDaemon(true);return t;});
 private final Object accessLock=new Object();
 private boolean accessDestroyed;
 private volatile AccessRequest accessRequest;
 ValueCallback<Uri[]> callback;
 String relinkId;
 int[] safeInsets={0,0,0,0};
 InputManager inputManager;
 final InputManager.InputDeviceListener padDevices=new InputManager.InputDeviceListener(){
  public void onInputDeviceAdded(int id){}
  public void onInputDeviceChanged(int id){}
  public void onInputDeviceRemoved(int id){pad("disconnect("+id+")");}
 };
 protected void onCreate(Bundle b){
  super.onCreate(b);
  games=getSharedPreferences("rom_profiles_v1",MODE_PRIVATE);
  migrateLegacy();rebuildUriIndex();
  if(b!=null)relinkId=b.getString("relinkId");
  web=new WebView(this);
  web.getSettings().setJavaScriptEnabled(true);
  web.getSettings().setDomStorageEnabled(true);
  web.getSettings().setAllowFileAccess(false);
  web.getSettings().setAllowContentAccess(false);
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
   public void onPageFinished(WebView w,String url){applySafeInsets();}
  });
  web.setWebChromeClient(new WebChromeClient(){
   public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb,FileChooserParams p){
    if(callback!=null)callback.onReceiveValue(null);
    callback=cb;
    Intent intent=documentIntent(p.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE);
    String[] types=p.getAcceptTypes();
    if(types!=null && types.length==1 && types[0]!=null && types[0].contains("/"))intent.setType(types[0]);
    try{startActivityForResult(intent,MEDIA);}
    catch(ActivityNotFoundException|SecurityException e){callback.onReceiveValue(null);callback=null;report("No document picker is available.","error");}
    return true;
   }
  });
  web.addJavascriptInterface(this,"Station");
  web.setOnApplyWindowInsetsListener((v,insets)->{
   if(Build.VERSION.SDK_INT>=30){android.graphics.Insets i=insets.getInsetsIgnoringVisibility(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());safeInsets=new int[]{i.top,i.right,i.bottom,i.left};}
   else{safeInsets=new int[]{Math.max(insets.getStableInsetTop(),insets.getSystemWindowInsetTop()),Math.max(insets.getStableInsetRight(),insets.getSystemWindowInsetRight()),Math.max(insets.getStableInsetBottom(),insets.getSystemWindowInsetBottom()),Math.max(insets.getStableInsetLeft(),insets.getSystemWindowInsetLeft())};
    if(Build.VERSION.SDK_INT>=28&&insets.getDisplayCutout()!=null){DisplayCutout c=insets.getDisplayCutout();safeInsets[0]=Math.max(safeInsets[0],c.getSafeInsetTop());safeInsets[1]=Math.max(safeInsets[1],c.getSafeInsetRight());safeInsets[2]=Math.max(safeInsets[2],c.getSafeInsetBottom());safeInsets[3]=Math.max(safeInsets[3],c.getSafeInsetLeft());}
   }applySafeInsets();return insets;
  });
  setContentView(web);web.requestApplyInsets();
  inputManager=(InputManager)getSystemService(INPUT_SERVICE);if(inputManager!=null)inputManager.registerInputDeviceListener(padDevices,new Handler(Looper.getMainLooper()));
  web.loadUrl("file:///android_asset/index.html");
 }
 protected void onSaveInstanceState(Bundle b){
  b.putString("relinkId",relinkId);super.onSaveInstanceState(b);
 }
 protected void onDestroy(){
  cancelDocumentAccess();
  if(inputManager!=null)inputManager.unregisterInputDeviceListener(padDevices);
  if(callback!=null){callback.onReceiveValue(null);callback=null;}
  if(web!=null){web.removeJavascriptInterface("Station");android.view.ViewParent parent=web.getParent();if(parent instanceof ViewGroup)((ViewGroup)parent).removeView(web);web.destroy();web=null;}
  super.onDestroy();
 }
 public void onWindowFocusChanged(boolean focus){
  super.onWindowFocusChanged(focus);
  if(focus){getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
   if(web!=null){web.requestApplyInsets();web.evaluateJavascript("if(typeof cabinetRefreshStatus==='function')cabinetRefreshStatus()",null);}}
  else pad("reset()");
 }
 protected void onPause(){pad("reset()");super.onPause();}
 private void applySafeInsets(){
  if(web==null)return;float density=getResources().getDisplayMetrics().density;if(density<=0)return;
  String[] sides={"top","right","bottom","left"};StringBuilder js=new StringBuilder("if(document.documentElement){");
  for(int i=0;i<4;i++)js.append("document.documentElement.style.setProperty('--native-safe-").append(sides[i]).append("','").append(safeInsets[i]/density).append("px');");
  web.evaluateJavascript(js.append("}").toString(),null);
 }
 private void pad(String call){if(web!=null)web.evaluateJavascript("if(window.NightshiftNativePad)window.NightshiftNativePad."+call,null);}
 private boolean controller(InputEvent e){
  InputDevice d=e.getDevice();int source=e.getSource();return (source&InputDevice.SOURCE_GAMEPAD)==InputDevice.SOURCE_GAMEPAD||(source&InputDevice.SOURCE_JOYSTICK)==InputDevice.SOURCE_JOYSTICK||
   (d!=null&&((d.getSources()&InputDevice.SOURCE_GAMEPAD)==InputDevice.SOURCE_GAMEPAD||(d.getSources()&InputDevice.SOURCE_JOYSTICK)==InputDevice.SOURCE_JOYSTICK)&&(source&InputDevice.SOURCE_DPAD)==InputDevice.SOURCE_DPAD);
 }
 private int controllerIndex(int key){
  switch(key){
   case KeyEvent.KEYCODE_BUTTON_A:return 0;case KeyEvent.KEYCODE_BUTTON_B:return 1;case KeyEvent.KEYCODE_BUTTON_X:return 2;case KeyEvent.KEYCODE_BUTTON_Y:return 3;
   case KeyEvent.KEYCODE_BUTTON_L1:return 4;case KeyEvent.KEYCODE_BUTTON_R1:return 5;case KeyEvent.KEYCODE_BUTTON_L2:return 6;case KeyEvent.KEYCODE_BUTTON_R2:return 7;
   case KeyEvent.KEYCODE_BUTTON_SELECT:return 8;case KeyEvent.KEYCODE_BUTTON_START:return 9;case KeyEvent.KEYCODE_BUTTON_THUMBL:return 10;case KeyEvent.KEYCODE_BUTTON_THUMBR:return 11;
   case KeyEvent.KEYCODE_DPAD_UP:return 12;case KeyEvent.KEYCODE_DPAD_DOWN:return 13;case KeyEvent.KEYCODE_DPAD_LEFT:return 14;case KeyEvent.KEYCODE_DPAD_RIGHT:return 15;
   case KeyEvent.KEYCODE_BUTTON_MODE:return 16;default:return -1;
  }
 }
 public boolean dispatchKeyEvent(KeyEvent e){
  int index=controllerIndex(e.getKeyCode());
  if(index>=0&&controller(e)&&(e.getAction()==KeyEvent.ACTION_DOWN||e.getAction()==KeyEvent.ACTION_UP)){
   if(e.getRepeatCount()==0)pad("button("+e.getDeviceId()+","+index+","+(e.getAction()==KeyEvent.ACTION_DOWN)+")");
   return true;
  }return super.dispatchKeyEvent(e);
 }
 private float axis(MotionEvent e,int axis){
  float v=e.getAxisValue(axis);return Float.isNaN(v)||Float.isInfinite(v)?0:Math.max(-1,Math.min(1,v));
 }
 public boolean dispatchGenericMotionEvent(MotionEvent e){
  if((e.getSource()&InputDevice.SOURCE_JOYSTICK)==InputDevice.SOURCE_JOYSTICK&&e.getAction()==MotionEvent.ACTION_MOVE){
   pad("axes("+e.getDeviceId()+","+axis(e,MotionEvent.AXIS_X)+","+axis(e,MotionEvent.AXIS_Y)+","+axis(e,MotionEvent.AXIS_HAT_X)+","+axis(e,MotionEvent.AXIS_HAT_Y)+")");return true;
  }return super.dispatchGenericMotionEvent(e);
 }
 public void onBackPressed(){web.evaluateJavascript("back()",null);}
 private static JSONObject json(String s){try{return new JSONObject(s);}catch(Exception e){return null;}}
 private static void put(JSONObject o,String k,Object v){try{o.put(k,v);}catch(JSONException e){throw new IllegalArgumentException(e);}}
 private static String trimmed(String s,String fallback,int max){
  s=s==null?"":s.trim();if(s.isEmpty())s=fallback;
  return s.length()>max?s.substring(0,max):s;
 }
 private static boolean content(Uri u){return u!=null && "content".equals(u.getScheme());}
 private static String stableId(String uri){
  try{byte[] b=MessageDigest.getInstance("SHA-256").digest(uri.getBytes(StandardCharsets.UTF_8));StringBuilder out=new StringBuilder("rom-");for(byte v:b)out.append(String.format(Locale.ROOT,"%02x",v&255));return out.toString();}
  catch(Exception e){throw new IllegalStateException(e);}
 }
 private static String systemFor(String name){
  String n=name.toLowerCase(Locale.ROOT);int pos=n.lastIndexOf('.');String ext=pos<0?"":n.substring(pos+1);
  switch(ext){
   case "nes":return "NES";case "sfc":case "smc":return "SNES";case "z64":case "n64":case "v64":return "Nintendo 64";
   case "gb":return "Game Boy";case "gbc":return "Game Boy Color";case "gba":return "Game Boy Advance";
   case "nds":return "Nintendo DS";case "3ds":return "Nintendo 3DS";case "gcm":case "rvz":return "GameCube / Wii";
   case "sms":return "Master System";case "md":case "gen":return "Mega Drive / Genesis";case "gg":return "Game Gear";
   // Generic zip/iso/bin/chd/cue can represent multiple systems, never guess.
   default:return SYSTEMS[0];
  }
 }
 private static String validSystem(String value){for(String s:SYSTEMS)if(s.equals(value))return s;return SYSTEMS[0];}
 // Locally persisted document-generation counter. It identifies a grant selection,
 // NOT file contents, and changes only when a link/restore is explicitly committed.
 static final class GrantRevision {
  static String normalize(String revision){return revision!=null&&revision.matches("[1-9][0-9]*")?revision:"1";}
  static String next(String revision){return new java.math.BigInteger(normalize(revision)).add(java.math.BigInteger.ONE).toString();}
  // A deliberately unlinked stable ID may recur if the same document is linked
  // again. Never reset its generation in that case.
  static String initial(String lastForgotten){return lastForgotten==null?"1":next(lastForgotten);}
  static boolean same(String firstUri,String firstRevision,String secondUri,String secondRevision){
   return firstUri!=null&&firstUri.equals(secondUri)&&normalize(firstRevision).equals(normalize(secondRevision));
  }
  static long size(long value){return value>=0&&value<=9007199254740991L?value:-1L;}
 }
 private static String forgottenGrantKey(String id){return FORGOTTEN_GRANT_PREFIX+id;}
 static String grantRevision(JSONObject p){return GrantRevision.normalize(p.optString("grantRevision","1"));}
 static boolean sameDocumentGrant(String uri,String revision,JSONObject p){return p!=null&&GrantRevision.same(uri,revision,p.optString("uri"),grantRevision(p));}
 private static void bindDocumentMetadata(JSONObject p,boolean replacing,long size){
  put(p,"grantRevision",replacing?GrantRevision.next(grantRevision(p)):grantRevision(p));
  put(p,"size",GrantRevision.size(size));p.remove("header");
 }
 private JSONObject fresh(Uri u,String name,String mime,String id){
  JSONObject p=new JSONObject();put(p,"id",id);put(p,"uri",u.toString());put(p,"file",trimmed(name,"Game document",240));
  put(p,"title",trimmed(name,"Game document",120));put(p,"mime",safeMime(mime));put(p,"system",systemFor(name));put(p,"emulator","");put(p,"handoff","linked");put(p,"grantRevision",GrantRevision.initial(games.getString(forgottenGrantKey(id),null)));
  return p;
 }
 private static String safeMime(String value){return value!=null && value.matches("[A-Za-z0-9][A-Za-z0-9.+_-]*/[A-Za-z0-9][A-Za-z0-9.+_-]*")?value:GENERIC;}
 private synchronized void migrateLegacy(){
  if(games.getBoolean(MIGRATED,false))return;
  SharedPreferences old=getSharedPreferences("doors",MODE_PRIVATE);
  SharedPreferences.Editor edit=games.edit();
  for(Map.Entry<String,?> e:old.getAll().entrySet()){
   Uri u=Uri.parse(e.getKey());if(!content(u)||!(e.getValue() instanceof String))continue;
   String id=stableId(u.toString());if(games.contains(id))continue;
   String name=(String)e.getValue();edit.putString(id,fresh(u,name,GENERIC,id).toString());
  }
  // Commit before marking migration completed; old source retained intact if commit fails.
  if(edit.putBoolean(MIGRATED,true).commit())old.edit().clear().apply();
 }
 private synchronized JSONObject profile(String id){
  if(id==null || !id.matches("rom-[a-f0-9]{64}"))return null;
  String v=games.getString(id,null);JSONObject p=json(v);
  return p!=null&&id.equals(p.optString("id"))&&content(Uri.parse(p.optString("uri")))?p:null;
 }
 private synchronized boolean persist(JSONObject p){
  String id=p.optString("id");JSONObject prior=profile(id);
  boolean ok=games.edit().putString(id,p.toString()).remove(forgottenGrantKey(id)).commit();
  if(ok){if(prior!=null){String k=docKey(Uri.parse(prior.optString("uri")));if(id.equals(uriIndex.get(k)))uriIndex.remove(k);}uriIndex.put(docKey(Uri.parse(p.optString("uri"))),id);}
  return ok;
 }
 private synchronized void rebuildUriIndex(){
  uriIndex.clear();for(String k:games.getAll().keySet()){JSONObject p=profile(k);if(p!=null)uriIndex.put(docKey(Uri.parse(p.optString("uri"))),k);}
 }
 private Set<Uri> readGrants(){
  Set<Uri> result=new HashSet<>();try{for(UriPermission p:getContentResolver().getPersistedUriPermissions())if(p.isReadPermission())result.add(p.getUri());}catch(SecurityException ignored){}return result;
 }
 private boolean hasRead(Uri u){return content(u)&&readGrants().contains(u);}
 private String docKey(Uri u){
  try{if(content(u)&&DocumentsContract.isDocumentUri(this,u))return "document:"+u.getAuthority()+":"+DocumentsContract.getDocumentId(u);}
  catch(RuntimeException ignored){}
  return u==null?"":u.toString();
 }
 private synchronized String matchingUri(Uri u){
  return uriIndex.get(docKey(u));
 }
 private boolean profileRead(JSONObject p){return profileRead(p,readGrants());}
 private boolean profileRead(JSONObject p,Set<Uri> grants){
  if(p==null)return false;Uri u=Uri.parse(p.optString("uri"));if(grants.contains(u))return true;
  try{
   Uri tree=Uri.parse(p.optString("tree"));
   return content(tree)&&DocumentsContract.isTreeUri(tree)&&DocumentsContract.isTreeUri(u)&&
    tree.getAuthority().equals(u.getAuthority())&&DocumentsContract.getTreeDocumentId(tree).equals(DocumentsContract.getTreeDocumentId(u))&&grants.contains(tree);
  }catch(RuntimeException e){return false;}
 }
 private String displayName(Uri u){
  String name=u.getLastPathSegment();
  try(Cursor c=getContentResolver().query(u,new String[]{OpenableColumns.DISPLAY_NAME},null,null,null)){
   if(c!=null&&c.moveToFirst()&&!c.isNull(0))name=c.getString(0);
  }catch(RuntimeException ignored){}
  return trimmed(name,"Game document",240);
 }
 private String mime(Uri u,String fallback){
  try{String s=getContentResolver().getType(u);return s==null?safeMime(fallback):safeMime(s);}
  catch(RuntimeException ignored){return safeMime(fallback);}
 }
 private Intent documentIntent(boolean multiple){
  return new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
   .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
   .putExtra(Intent.EXTRA_ALLOW_MULTIPLE,multiple);
 }
 private void openDocuments(int request,boolean multi){
  try{startActivityForResult(documentIntent(multi),request);}
  catch(ActivityNotFoundException|SecurityException e){report("The Android document picker could not open.","error");}
 }
 @JavascriptInterface public void pick(){runOnUiThread(()->openDocuments(LINK,true));}
 @JavascriptInterface public void pickFolder(){runOnUiThread(()->{
  try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION|Intent.FLAG_GRANT_PREFIX_URI_PERMISSION),TREE);}
  catch(ActivityNotFoundException|SecurityException e){report("Android folder picker is unavailable.","error");}
 });}
 private static boolean romFilename(String name){
  if(name==null)return false;return name.toLowerCase(Locale.ROOT).matches(".*[.](nes|fds|sfc|smc|z64|n64|v64|gb|gbc|gba|nds|3ds|cia|gcm|rvz|wbfs|sms|md|gen|gg|32x|pce|sg|chd|cue|iso|cso|pbp|zip|7z|nsp|xci|wad|bin|rom)$");
 }
 private synchronized boolean linkTreeDocument(Uri tree,Uri u,String name,String type,long size){
  String match=matchingUri(u);
  JSONObject before=match==null?null:profile(match);
  if(before!=null&&profileRead(before))return false;
  String id=match==null?stableId(docKey(u)):match;
  JSONObject p=before==null?fresh(u,name,type,id):before;
  Uri oldUri=Uri.parse(p.optString("uri")),oldTree=Uri.parse(p.optString("tree"));
  put(p,"uri",u.toString());put(p,"tree",tree.toString());put(p,"file",name);put(p,"mime",safeMime(type));put(p,"handoff","linked");put(p,"handoffMessage","");bindDocumentMetadata(p,before!=null,size);
  if(!p.optString("emulator").isEmpty()&&!canHandle(p,p.optString("emulator")))put(p,"emulator","");
  if(!persist(p))return false;
  if(!oldUri.equals(u))release(oldUri);
  if(!oldTree.equals(tree))release(oldTree);
  return true;
 }
 private void scanTree(Uri tree){
  // User-supplied tree only; bounded BFS, never reads file bodies or copies ROMs.
  if(scanning){report("Another folder scan is already running.","error");return;}
  if(!content(tree)||!DocumentsContract.isTreeUri(tree)){report("Choose a readable game folder.","error");return;}
  try{if(!hasRead(tree))getContentResolver().takePersistableUriPermission(tree,Intent.FLAG_GRANT_READ_URI_PERMISSION);}
  catch(SecurityException|IllegalArgumentException e){report("Folder provider did not grant lasting access.","error");return;}
  if(!hasRead(tree)){report("Folder access could not be saved.","error");return;}
  scanning=true;report("Scanning selected folder for game documents…","scan");
  new Thread(()->{
   int linked=0,seen=0,folders=0,errors=0;boolean limited=false;
   try{
   ArrayDeque<String> queue=new ArrayDeque<>();HashSet<String> visited=new HashSet<>();queue.add(DocumentsContract.getTreeDocumentId(tree));
   String[] cols={DocumentsContract.Document.COLUMN_DOCUMENT_ID,DocumentsContract.Document.COLUMN_DISPLAY_NAME,DocumentsContract.Document.COLUMN_MIME_TYPE,DocumentsContract.Document.COLUMN_FLAGS,DocumentsContract.Document.COLUMN_SIZE};
   while(!queue.isEmpty()&&folders<512&&seen<10000&&linked<1024){
    String dir=queue.removeFirst();if(!visited.add(dir))continue;folders++;
    Uri children=DocumentsContract.buildChildDocumentsUriUsingTree(tree,dir);
    try(Cursor c=getContentResolver().query(children,cols,null,null,null)){
     if(c==null){errors++;continue;}
     while(seen<10000&&linked<1024&&c.moveToNext()){
      seen++;String id=c.getString(0),name=c.getString(1),type=c.getString(2);int flags=c.isNull(3)?0:c.getInt(3);
      if(id==null||name==null)continue;
      if(DocumentsContract.Document.MIME_TYPE_DIR.equals(type)){if(queue.size()<512)queue.add(id);else limited=true;continue;}
      if((flags&DocumentsContract.Document.FLAG_VIRTUAL_DOCUMENT)!=0||!romFilename(name))continue;
      Uri u=DocumentsContract.buildDocumentUriUsingTree(tree,id);
      int sizeColumn=c.getColumnIndex(DocumentsContract.Document.COLUMN_SIZE);long size=sizeColumn>=0&&!c.isNull(sizeColumn)?c.getLong(sizeColumn):-1;
      if(linkTreeDocument(tree,u,trimmed(name,"Game document",240),type,size))linked++;
     }
    }catch(RuntimeException e){errors++;}
   }
   if(!queue.isEmpty()||seen>=10000||folders>=512||linked>=1024)limited=true;
   }catch(RuntimeException e){errors++;}
   finally{release(tree);scanning=false;}
   report(linked+" new or restored cabinet"+(linked==1?"":"s")+"; checked "+seen+" entries"+(limited?" (scan limit reached; link more files individually)":"")+(errors>0?"; "+errors+" folders unavailable":""),errors>0?"error":"changed");
  },"Nightshift-folder-scan").start();
 }
 @JavascriptInterface public void relink(String id){runOnUiThread(()->{
  if(profile(id)==null){report("This cabinet no longer exists.","error");return;}
  relinkId=id;openDocuments(RELINK,false);
 });}
 private ArrayList<Uri> picked(Intent data){
  LinkedHashSet<Uri> list=new LinkedHashSet<>();if(data!=null){
   ClipData c=data.getClipData();
   if(c!=null)for(int i=0;i<c.getItemCount();i++){Uri u=c.getItemAt(i).getUri();if(content(u))list.add(u);}
   if(content(data.getData()))list.add(data.getData());
  }
  return new ArrayList<>(list);
 }
 private synchronized void release(Uri u){
  if(!content(u))return;
  synchronized(this){for(String k:games.getAll().keySet()){JSONObject p=profile(k);if(p!=null&&(u.toString().equals(p.optString("uri"))||u.toString().equals(p.optString("tree"))))return;}}
  try{getContentResolver().releasePersistableUriPermission(u,Intent.FLAG_GRANT_READ_URI_PERMISSION);}catch(RuntimeException ignored){}
 }
 private synchronized String link(Uri u,String replace){
  String match=matchingUri(u);
  if(replace!=null&&match!=null&&!replace.equals(match))return "already linked to another cabinet";
  JSONObject before=replace==null?null:profile(replace);
  if(replace!=null&&before==null)return "cabinet no longer exists";
  boolean prior=hasRead(u);
  try{if(!prior)getContentResolver().takePersistableUriPermission(u,Intent.FLAG_GRANT_READ_URI_PERMISSION);}
  catch(SecurityException|IllegalArgumentException e){return "provider did not grant lasting access";}
  if(!hasRead(u)){if(!prior)release(u);return "persistent access not available";}
  String name=displayName(u), mime=mime(u,GENERIC);
  String id=replace!=null?replace:match!=null?match:stableId(u.toString());
  JSONObject p=before!=null?before:profile(id);boolean replacing=p!=null;
  if(p==null)p=fresh(u,name,mime,id);
  Uri prev=Uri.parse(p.optString("uri")),prevTree=Uri.parse(p.optString("tree"));
  put(p,"uri",u.toString());put(p,"tree","");put(p,"file",name);put(p,"mime",mime);put(p,"handoff","linked");put(p,"handoffMessage","");bindDocumentMetadata(p,replacing,documentSize(u));
  // A relink retains user title/system but clears explicit handler if it no longer accepts the new file.
  if(replace!=null&&!p.optString("emulator").isEmpty()&&!canHandle(p,p.optString("emulator")))put(p,"emulator","");
  if(!persist(p)){if(!prior)release(u);return "could not save cabinet profile";}
  if(!prev.equals(u))release(prev);release(prevTree);
  return null;
 }
 protected void onActivityResult(int req,int code,Intent data){
  super.onActivityResult(req,code,data);
  if(req==TREE){if(code==RESULT_OK&&data!=null)scanTree(data.getData());else report("No folder was changed.","cancel");return;}
  if(req==MEDIA){
   if(callback!=null){ArrayList<Uri> list=code==RESULT_OK?picked(data):new ArrayList<>();callback.onReceiveValue(list.isEmpty()?null:list.toArray(new Uri[0]));callback=null;}return;
  }
  if(req!=LINK&&req!=RELINK)return;
  String replace=req==RELINK?relinkId:null;relinkId=null;
  if(code!=RESULT_OK){report("No document was changed.","cancel");return;}
  ArrayList<Uri> list=picked(data);if(list.isEmpty()){report("No readable document selected.","error");return;}
  if(req==RELINK&&replace==null){report("Relink interrupted; please select the cabinet again.","error");return;}
  int done=0,failed=0;String reason="";
  for(Uri u:list){String e=link(u,replace);if(e==null)done++;else{failed++;reason=e;}if(req==RELINK)break;}
  report(done+(done==1?" cabinet linked":" cabinets linked")+(failed>0?"; "+failed+" failed: "+reason:""),failed>0?"error":"changed");
 }
 private void report(String message,String kind){runOnUiThread(()->{
  android.widget.Toast.makeText(this,message,android.widget.Toast.LENGTH_LONG).show();
  if(web!=null)web.evaluateJavascript("if(typeof stationResult==='function')stationResult("+JSONObject.quote(message)+","+JSONObject.quote(kind)+")",null);
 });}
 @JavascriptInterface public synchronized String titles(){
  JSONObject names=new JSONObject();
  for(String k:games.getAll().keySet()){JSONObject p=profile(k);if(p!=null)put(names,k,p.optString("title"));}
  return names.toString();
 }
 @JavascriptInterface public synchronized String profiles(){
  JSONArray list=new JSONArray();Set<Uri> grants=readGrants();
  // One-time metadata migration for old profiles; update in one commit rather
  // than synchronously persisting each of hundreds of entries. Never open ROMs.
  SharedPreferences.Editor migration=null;
  for(String k:games.getAll().keySet()){
   JSONObject p=profile(k);if(p==null)continue;JSONObject safe=new JSONObject();
   boolean readable=profileRead(p,grants),changed=false;String revision=grantRevision(p);
   if(!revision.equals(p.optString("grantRevision"))){
    put(p,"grantRevision",revision);changed=true;
    // Older profiles cleared the cached header on every successful relink.
    // Preserve prior inspection as evidence for this initial revision only.
    JSONObject oldHeader=p.optJSONObject("header");if(oldHeader!=null&&!oldHeader.has("grantRevision"))put(oldHeader,"grantRevision",revision);
   }
   if(!p.has("size")&&readable){put(p,"size",GrantRevision.size(documentSize(Uri.parse(p.optString("uri")))));changed=true;}
   if(changed){if(migration==null)migration=games.edit();migration.putString(k,p.toString());}
   for(String field:new String[]{"id","file","title","mime","system","emulator","handoff","handoffMessage"})put(safe,field,p.optString(field));
   long size=GrantRevision.size(p.optLong("size",-1));
   put(safe,"size",size<0?JSONObject.NULL:Long.valueOf(size));put(safe,"grantRevision",revision);
   put(safe,"readable",readable);put(safe,"source",p.optString("tree").isEmpty()?"document":"folder");
   JSONObject header=p.optJSONObject("header");if(header!=null&&revision.equals(header.optString("grantRevision")))put(safe,"header",header);
   if(p.optJSONArray("history")!=null)put(safe,"history",p.optJSONArray("history"));list.put(safe);
  }
  if(migration!=null)migration.commit();
  return list.toString();
 }
 @JavascriptInterface public String systems(){return new JSONArray(Arrays.asList(SYSTEMS)).toString();}
 @JavascriptInterface public synchronized boolean updateProfile(String id,String title,String system,String emulator){
  JSONObject p=profile(id);if(p==null)return false;
  emulator=emulator==null?"":emulator;
  if(!emulator.isEmpty()&&!canHandle(p,emulator))return false;
  put(p,"title",trimmed(title,p.optString("file"),120));put(p,"system",validSystem(system));put(p,"emulator",emulator);
  return persist(p);
 }
 @JavascriptInterface public synchronized void forget(String id){
  JSONObject p=profile(id);if(p==null)return;
  // Atomic generation tombstone + removal; no URI, title or media retained here.
  if(games.edit().putString(forgottenGrantKey(id),grantRevision(p)).remove(id).commit()){String key=docKey(Uri.parse(p.optString("uri")));if(id.equals(uriIndex.get(key)))uriIndex.remove(key);release(Uri.parse(p.optString("uri")));release(Uri.parse(p.optString("tree")));}
  else report("Could not remove the cabinet link. Try again.","error");
 }
 private Intent romIntent(JSONObject p){
  Uri u=Uri.parse(p.optString("uri"));
  Intent i=new Intent(Intent.ACTION_VIEW).setDataAndType(u,mime(u,p.optString("mime",GENERIC)))
   .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);i.setClipData(ClipData.newRawUri("Game document",u));return i;
 }
 private List<ResolveInfo> candidates(JSONObject p){
  if(p==null||!profileRead(p))return Collections.emptyList();
  try{return getPackageManager().queryIntentActivities(romIntent(p),PackageManager.MATCH_DEFAULT_ONLY);}
  catch(RuntimeException e){return Collections.emptyList();}
 }
 private boolean canHandle(JSONObject p,String packageName){
  if(packageName==null||packageName.equals(getPackageName()))return false;
  for(ResolveInfo r:candidates(p))if(r.activityInfo!=null&&packageName.equals(r.activityInfo.packageName))return true;
  return false;
 }
 @JavascriptInterface public String handlers(String id){
  JSONObject p=profile(id);JSONArray list=new JSONArray();Set<String> seen=new HashSet<>();PackageManager pm=getPackageManager();
  for(ResolveInfo r:candidates(p)){
   if(r.activityInfo==null)continue;String k=r.activityInfo.packageName;
   if(k.equals(getPackageName())||!seen.add(k))continue;
   JSONObject row=new JSONObject();put(row,"package",k);put(row,"label",trimmed(r.loadLabel(pm).toString(),k,120));list.put(row);
  }
  return list.toString();
 }
 @JavascriptInterface public void play(String id){JSONObject p=profile(id);openRom(id,false,p==null?"":grantRevision(p));}
 @JavascriptInterface public void playProfile(String id){JSONObject p=profile(id);openRom(id,true,p==null?"":grantRevision(p));}
 @JavascriptInterface public void playChecked(String id,String revision){openRom(id,false,revision);}
 @JavascriptInterface public void playProfileChecked(String id,String revision){openRom(id,true,revision);}
 private synchronized void handoff(String id,String state,String msg){
  JSONObject p=profile(id);if(p==null)return;put(p,"handoff",state);put(p,"handoffMessage",msg);
  JSONArray old=p.optJSONArray("history"),history=new JSONArray();JSONObject event=new JSONObject();
  put(event,"at",System.currentTimeMillis());put(event,"state",state);put(event,"message",msg);history.put(event);
  if(old!=null)for(int i=0;i<Math.min(old.length(),11);i++){JSONObject item=old.optJSONObject(i);if(item!=null)history.put(item);}
  put(p,"history",history);persist(p);
 }
 private void launchError(String id,String msg){handoff(id,"failed",msg);report(msg,"error");}
 private void openRom(String id,boolean preferred,String revision){runOnUiThread(()->{synchronized(this){
  JSONObject p=profile(id);if(p==null){report("Cabinet not found.","error");return;}
  if(revision==null||!revision.equals(grantRevision(p))){report("Document link changed. Reopen the cabinet before launching.","error");return;}
  Uri u=Uri.parse(p.optString("uri"));
  if(!profileRead(p)){launchError(id,"Document permission is unavailable. Relink the file to this cabinet.");return;}
  try{
   Intent i=romIntent(p);String k=p.optString("emulator");
   if(preferred&&!k.isEmpty()){
    if(!canHandle(p,k)){launchError(id,"Saved app is unavailable or does not advertise support for this file. Choose another app.");return;}
    startActivity(i.setPackage(k));handoff(id,"sent","File link sent to saved app; game start is not confirmed.");
   }else{
    if(candidates(p).stream().noneMatch(r->r.activityInfo!=null&&!getPackageName().equals(r.activityInfo.packageName))){
     launchError(id,"No installed app advertises support for this file link. Use an emulator with Android file-link support.");return;}
    Intent chooser=Intent.createChooser(i,"Open game document with…").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
    startActivity(chooser);handoff(id,"chooser","Android chooser requested; selection and game start are not confirmed.");
   }
  }catch(ActivityNotFoundException|SecurityException|IllegalArgumentException e){launchError(id,"Android could not send this document. Check access or select another app.");}
 }});}
 // Explicit, local, bounded visual preview of classic iNES CHR-ROM only.
 // No emulator execution, audio extraction, downloading, or arbitrary ROM parsing.
 static final class NesVisual {
  static byte[] readExact(InputStream in,int n)throws IOException{
   byte[] b=new byte[n];int pos=0;while(pos<n){int k=in.read(b,pos,n-pos);if(k<0)throw new EOFException("Truncated game document");if(k==0){int v=in.read();if(v<0)throw new EOFException("Truncated game document");b[pos++]=(byte)v;}else pos+=k;}return b;
  }
  static boolean classic(byte[] h){return h.length==16&&h[0]=='N'&&h[1]=='E'&&h[2]=='S'&&h[3]==0x1a&&(h[7]&0x0c)==0;}
  static int chrStart(byte[] h)throws IOException{
   if(!classic(h))throw new IOException("Not a supported classic iNES header");
   if((h[4]&255)==0)throw new IOException("Invalid zero PRG bank count");
   if((h[5]&255)==0)throw new IOException("CHR-RAM game: no stored CHR-ROM tiles");
   return 16+((h[6]&4)!=0?512:0)+(h[4]&255)*16384;
  }
  static byte[] pixels(InputStream in)throws IOException{
   byte[] header=readExact(in,16);int remaining=chrStart(header)-16;
   // Bounded streaming skip even if InputStream.skip() returns zero.
   while(remaining>0){long n=in.skip(remaining);if(n<=0){if(in.read()<0)throw new EOFException("Truncated game document");n=1;}remaining-=(int)n;}
   byte[] chr=readExact(in,8192),out=new byte[128*256];
   for(int tile=0;tile<512;tile++)for(int y=0;y<8;y++)for(int x=0;x<8;x++){
    int lo=(chr[tile*16+y]>>(7-x))&1,hi=(chr[tile*16+y+8]>>(7-x))&1;
    out[(tile/16*8+y)*128+tile%16*8+x]=(byte)(lo+2*hi);
   }return out;
  }
 }
 // Local header identification only. Bounded prefix; neither executable validation nor
 // authentication. No Nintendo logo copies or commercial ROM data bundled.
 static final class RomHeader {
  static final int LIMIT=0x10200; // conventional LoROM/HiROM with optional 512-byte copier prefix
  static byte[] prefix(InputStream in)throws IOException{return prefix(in,LIMIT);}
  static byte[] prefix(InputStream in,int limit)throws IOException{
   if(limit<0||limit>LIMIT)throw new IllegalArgumentException("Invalid prefix limit");
   ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] b=new byte[Math.min(4096,Math.max(1,limit))];
   while(out.size()<limit){int n=in.read(b,0,Math.min(b.length,limit-out.size()));if(n<0)break;if(n==0){int v=in.read();if(v<0)break;out.write(v);}else out.write(b,0,n);}
   return out.toByteArray();
  }
  static String extension(String name){if(name==null)return "";String n=name.toLowerCase(Locale.ROOT);int i=n.lastIndexOf('.');return i<0?"":n.substring(i+1);}
  static Match filenameOnly(String name){
   String ext=extension(name);
   if(!Arrays.asList("iso","cso","pbp","zip","7z","chd","cue").contains(ext))return null;
   Match m=new Match(ext.toUpperCase(Locale.ROOT)+" file extension (not inspected)","Auto / unknown","Unverified extension only");
   m.detail="No document body was opened; file extension is not proof of a platform or game.";
   m.reason=ext.equals("zip")||ext.equals("7z")?"Archive not opened or unpacked. Link an individual authorized game document for inspection.":"Disc/container extension alone cannot verify PSP or another system. Delegate to a compatible installed app.";
   return m;
  }
  static int prefixLimit(String name){if(filenameOnly(name)!=null)return 0;return extension(name).equals("nds")?0x200:LIMIT;}

  static int u(byte[] b,int i){return b[i]&255;}
  static int le16(byte[] b,int i){return u(b,i)+(u(b,i+1)<<8);}
  static long le32(byte[] b,int i){return ((long)u(b,i+3)<<24)|((long)u(b,i+2)<<16)|((long)u(b,i+1)<<8)|u(b,i);}
  static long be32(byte[] b,int i){return ((long)u(b,i)<<24)|((long)u(b,i+1)<<16)|((long)u(b,i+2)<<8)|u(b,i+3);}
  static String ascii(byte[] b,int off,int len){
   StringBuilder s=new StringBuilder();boolean meaningful=false;
   for(int i=off;i<off+len;i++){int c=u(b,i);if(c==0){for(int j=i+1;j<off+len;j++)if(u(b,j)!=0&&u(b,j)!=32)return "";break;}
    if(c<32||c>126)return "";s.append((char)c);if(c!=32)meaningful=true;}
   return meaningful?s.toString().trim():"";
  }
  static boolean textCode(String s,int length){return s.length()==length&&s.matches("[A-Z0-9]+");}
  static class Match {
   String format,family,status,title="",product="",region="",detail="",reason="";
   boolean canPreview;
   Match(String f,String g,String c){format=f;family=g;status=c;}
  }
  static Match gba(byte[] b){
   if(b.length<0xc0||u(b,0xb2)!=0x96||u(b,0xb3)!=0)return null;
   for(int i=0xb5;i<=0xbb;i++)if(u(b,i)!=0)return null;
   if(u(b,0xbe)!=0||u(b,0xbf)!=0)return null;
   int sum=0x19;for(int i=0xa0;i<=0xbc;i++)sum+=u(b,i);
   if(((-sum)&255)!=u(b,0xbd))return null;
   String title=ascii(b,0xa0,12),code=ascii(b,0xac,4),maker=ascii(b,0xb0,2);
   if(title.isEmpty()||!textCode(code,4)||!textCode(maker,2))return null;
   Match m=new Match("Game Boy Advance cartridge header","Game Boy Advance","Header consistency checks passed");
   m.title=title;m.product=code;m.region=regionCode(code.charAt(3));
   m.detail="Fixed byte 96h, reserved fields, title/product/maker fields and 8-bit header checksum agree. Maker "+maker+". Logo and complete ROM checksum not authenticated.";
   m.reason="GBA graphics addresses vary by title. No generic sprite extraction is available.";return m;
  }
  static String regionCode(char c){
   switch(c){case 'J':return "J · Japan code";case 'E':return "E · North America code";case 'P':return "P · Europe code";case 'D':return "D · German code";case 'F':return "F · French code";case 'I':return "I · Italian code";case 'S':return "S · Spanish code";case 'K':return "K · Korean code";case 'U':return "U · Australian code";default:return c+" · unclassified product suffix";}
  }
  static Match gb(byte[] b,long size){
   if(b.length<0x150)return null;
   int ck=0;for(int i=0x134;i<=0x14c;i++)ck=(ck-u(b,i)-1)&255;
   if(ck!=u(b,0x14d))return null;
   int flag=u(b,0x143),rom=u(b,0x148),dest=u(b,0x14a),cgb=(flag==0x80||flag==0xc0)?flag:0;
   if(dest>1||!(rom<=8||rom==0x52||rom==0x53||rom==0x54))return null;
   // CGB title and manufacturer fields overlap; report conservative 11-character title.
   String title=ascii(b,0x134,cgb!=0?11:16);if(title.isEmpty())return null;
   long expected=rom<=8?(32768L<<rom):rom==0x52?72*16384L:rom==0x53?80*16384L:96*16384L;
   if(size>=0&&size<expected)return null;
   Match m=new Match(cgb!=0?"Game Boy Color cartridge header":"Game Boy cartridge header",cgb!=0?"Game Boy Color":"Game Boy","Header consistency checks passed");
   m.title=title;m.region=dest==0?"0 · Japanese destination field":"1 · non-Japanese destination field";
   m.detail="8-bit header checksum and destination/ROM size fields agree. Declared ROM "+expected+" bytes. CGB flag "+Integer.toHexString(flag)+ "h; logo/global checksum not authenticated.";
   m.reason="GB/GBC graphics data locations are game-specific; no generic extraction.";return m;
  }
  static Match genesis(byte[] b,long size){
   if(b.length<0x200)return null;
   String marker=ascii(b,0x100,16);if(!marker.equals("SEGA MEGA DRIVE")&&!marker.equals("SEGA GENESIS"))return null;
   String domestic=ascii(b,0x120,48),international=ascii(b,0x150,48),product=ascii(b,0x180,14);
   long start=be32(b,0x1a0),end=be32(b,0x1a4);
   if((domestic.isEmpty()&&international.isEmpty())||product.isEmpty()||start!=0||end<0x1ff||end>0x0fffffffL||(size>=0&&end+1>size))return null;
   Match m=new Match("Mega Drive / Genesis cartridge header","Mega Drive / Genesis","Header structure checks passed");
   m.title=international.isEmpty()?domestic:international;m.product=product;m.region=ascii(b,0x1f0,16);
   m.detail=marker+" system marker, printable title/product and conventional ROM address range 0–"+Long.toHexString(end)+"h. Declared checksum "+Integer.toHexString(u(b,0x18e)*256+u(b,0x18f))+"h not recomputed.";
   m.reason="Graphics data can be compressed or game-specific. No generic sprite extraction.";return m;
  }
  static Match snes(byte[] b,int offset,boolean hi,long size){
   if(offset+64>b.length)return null;
   String title=ascii(b,offset,21);if(title.isEmpty())return null;
   int map=u(b,offset+0x15),rom=u(b,offset+0x17),region=u(b,offset+0x19),complement=le16(b,offset+0x1c),checksum=le16(b,offset+0x1e),reset=le16(b,offset+0x3c);
   // Additional low-header map 23/type 35 candidate observed in supplied Kirby.
   // Preserve other map/type combinations as unknown rather than guessing.
   boolean extended=!hi&&map==0x23&&u(b,offset+0x16)==0x35;
   if(hi?(map!=0x21&&map!=0x31):(map!=0x20&&map!=0x30&&!extended))return null;
   if(rom<7||rom>14||region>0x14||reset<0x8000||(complement^checksum)!=0xffff||checksum==0||checksum==0xffff)return null;
   int copier=(offset==0x81c0||offset==0x101c0)?512:0;
   if(size>=0&&(size<offset+64||(size-copier)%1024!=0))return null;
   Match m=new Match("SNES "+(extended?"map 23/type 35":hi?"HiROM":"LoROM")+(copier==512?" · possible copier prefix":""),"SNES","Heuristic header candidate (not conclusive)");
   m.title=title;m.region=Integer.toString(region)+" · raw region field";
   m.detail="Printable title, conventional map byte "+Integer.toHexString(map)+"h, header checksum/complement pair and reset vector agree at file offset "+Integer.toHexString(offset)+"h. Full checksum not recomputed.";
   m.reason="SNES mapper and asset layouts vary. No generic sprite extraction.";return m;
  }
  // Conventional 8-bit Sega header positions only (no arbitrary signature scan).
  static long segaSize(int n){
   switch(n){case 0:return 256*1024L;case 1:return 512*1024L;case 2:return 1024*1024L;
    case 0xa:return 8*1024L;case 0xb:return 16*1024L;case 0xc:return 32*1024L;case 0xd:return 48*1024L;
    case 0xe:return 64*1024L;case 0xf:return 128*1024L;default:return -1;}
  }
  static Match sega8(byte[] b,int offset,long size){
   if(offset+16>b.length||!"TMR SEGA".equals(ascii(b,offset,8)))return null;
   int last=u(b,offset+15),region=last>>>4,code=last&15;
   if(region<3||region>7)return null;
   long expected=segaSize(code);
   if(expected<0||expected<offset+16||(size>=0&&size<expected))return null;
   // Header typically ends at 8/16/32 KiB. Preserve all plausible hits, even
   // if another conventional location disagrees; no automatic winner.
   if(offset!=Math.min(expected,32768L)-16)return null;
   String family=region<=4?"Master System":"Game Gear";
   String[] names={"Japan Master System","Export Master System","Japan Game Gear","Export Game Gear","International Game Gear"};
   Match m=new Match(family+" TMR SEGA header",family,"Conventional header candidate (not full checksum)");
   m.region=region+" · "+names[region-3];
   m.product=String.format(Locale.ROOT,"%02X%02X%02X",u(b,offset+12),u(b,offset+13),u(b,offset+14));
   m.detail="TMR SEGA marker at "+Integer.toHexString(offset)+"h, raw region/size code "+Integer.toHexString(last)+"h; nominal "+expected+" bytes (may understate physical ROM). Raw product/revision bytes shown; declared checksum "+Integer.toHexString(le16(b,offset+10))+"h not recomputed.";
   m.reason="SMS/Game Gear header is a format candidate, not authentication or an emulator capability. No generic sprite extraction.";return m;
  }
  static int crc16(byte[] b,int offset,int count){
   int crc=0xffff;
   for(int i=offset;i<offset+count;i++){crc^=u(b,i);for(int bit=0;bit<8;bit++)crc=(crc&1)!=0?(crc>>>1)^0xa001:crc>>>1;}
   return crc&0xffff;
  }
  static boolean dsRange(long offset,long amount,long header,long used){
   return amount>0&&offset>=header&&(offset&3)==0&&offset<=used&&amount<=used-offset;
  }
  static boolean dsOptionalRange(long offset,long amount,long header,long used,int multiple){
   return amount==0?(offset==0||offset>=header&&offset<=used):dsRange(offset,amount,header,used)&&amount%multiple==0;
  }
  static boolean dsCodeRange(long load,long entry,long amount,boolean arm9){
   long mask=entry&~1L,end=arm9?0x03000000L:0x04000000L;
   return load>=0x02000000L&&load<end&&(load&3)==0&&amount>0&&amount<=end-load&&mask>=load&&mask<load+amount;
  }
  static Match nds(byte[] b,long size){
   if(b.length<0x160)return null;
   String title=ascii(b,0,12),code=ascii(b,0x0c,4),maker=ascii(b,0x10,2);
   int unit=u(b,0x12),cap=u(b,0x14);
   if(title.isEmpty()||!textCode(code,4)||!textCode(maker,2)||(unit!=0&&unit!=2&&unit!=3)||cap>13)return null;
   int logo=le16(b,0x15c),headerCRC=le16(b,0x15e);
   if(crc16(b,0xc0,156)!=logo||crc16(b,0,0x15e)!=headerCRC)return null;
   boolean varied=false;for(int i=0xc1;i<0x15c;i++)if(b[i]!=b[0xc0]){varied=true;break;}if(!varied)return null;
   long used=le32(b,0x80),head=le32(b,0x84),capacity=131072L<<cap;
   if(head<0x200||head>0x10000||(head&0x1ff)!=0||used<=head||used>capacity||(size>=0&&used>size))return null;
   long a9=le32(b,0x20),n9=le32(b,0x2c),a7=le32(b,0x30),n7=le32(b,0x3c);
   if(!dsRange(a9,n9,head,used)||!dsRange(a7,n7,head,used)||(a9<a7+n7&&a7<a9+n9))return null;
   if(!dsCodeRange(le32(b,0x28),le32(b,0x24),n9,true)||!dsCodeRange(le32(b,0x38),le32(b,0x34),n7,false))return null;
   if(!dsOptionalRange(le32(b,0x40),le32(b,0x44),head,used,1)||!dsOptionalRange(le32(b,0x48),le32(b,0x4c),head,used,8)
     ||!dsOptionalRange(le32(b,0x50),le32(b,0x54),head,used,32)||!dsOptionalRange(le32(b,0x58),le32(b,0x5c),head,used,32))return null;
   long banner=le32(b,0x68);if(banner!=0&&!dsRange(banner,0x840,head,used))return null;
   Match m=new Match("Nintendo DS cartridge header","Nintendo DS","Header CRC and layout checks passed (not authentication)");
   m.title=title;m.product=code;m.region=regionCode(code.charAt(3));
   m.detail="Logo-region CRC and header CRC agree, "+(logo==0xcf56?"standard logo CRC value":"nonstandard logo CRC value")+"; conventional unit "+unit+", ARM9/ARM7 ROM/RAM/entry ranges, optional table/banner bounds and declared used size "+used+" bytes are plausible. Logo identity, extended DSi fields and complete ROM integrity not authenticated.";
   m.reason="Header inspection only; no CPU execution, banner extraction or generic game graphics extraction.";return m;
  }
  static Match inspect(byte[] b,long size){
   List<Match> matches=new ArrayList<>();
   if(b.length>=16&&b[0]=='N'&&b[1]=='E'&&b[2]=='S'&&b[3]==26){
    byte[] h=Arrays.copyOf(b,16);Match m=new Match(NesVisual.classic(h)?"Classic iNES":"NES header variant (unsupported)","NES","Header marker found");
    if(NesVisual.classic(h)){
     int prg=u(h,4),chr=u(h,5);long total=16L+((h[6]&4)!=0?512:0)+prg*16384L+chr*8192L;
     m.detail="iNES marker; "+prg+" PRG and "+chr+" CHR bank(s). Full game validity not checked.";
     if(prg==0||(size>=0&&size<total)){m.status="Inconsistent or truncated iNES header";m.reason="Declared classic iNES bank sizes are invalid or exceed the document.";}
     else{try{NesVisual.chrStart(h);m.canPreview=true;m.status="Classic header and bank declarations";}catch(IOException e){m.reason=e.getMessage();}}
    }else m.reason="Extended iNES/NES 2.0 variants are not decoded by the tile preview.";
    matches.add(m);
   }
   for(Match m:new Match[]{gba(b),gb(b,size),genesis(b,size),snes(b,0x7fc0,false,size),snes(b,0xffc0,true,size),snes(b,0x81c0,false,size),snes(b,0x101c0,true,size),sega8(b,0x1ff0,size),sega8(b,0x3ff0,size),sega8(b,0x7ff0,size),nds(b,size)})if(m!=null)matches.add(m);
   if(matches.size()==1)return matches.get(0);
   if(matches.size()>1){
    Match m=new Match("Ambiguous cartridge header","Auto / unknown","Multiple header candidates");
    StringBuilder d=new StringBuilder();for(Match hit:matches){if(d.length()>0)d.append("; ");d.append(hit.format);}m.detail=d.toString();m.reason="No extraction or automatic platform label from ambiguous headers.";return m;
   }
   Match m=new Match("Unknown / unsupported header","Auto / unknown","No supported header match");
   if(b.length>=4&&b[0]=='P'&&b[1]=='K'&&(b[2]==3||b[2]==5||b[2]==7)){m.format="ZIP archive (not opened)";m.reason="Select an individual game document for inspection.";}
   else if(b.length>=6&&u(b,0)==0x37&&u(b,1)==0x7a&&u(b,2)==0xbc&&u(b,3)==0xaf&&u(b,4)==0x27&&u(b,5)==0x1c){m.format="7z archive (not opened)";m.reason="Select an individual game document for inspection.";}
   else m.reason="Filename extensions are not proof of format. This bounded reader supports conventional iNES, GB/GBC, GBA, Mega Drive/Genesis , common SNES, Master System/Game Gear and Nintendo DS header candidates only.";
   return m;
  }
 }
 // Diagnostic is asynchronous: a provider can block in open/read despite a
 // one-byte budget. Never run provider I/O on Activity or WebView bridge threads.
 private static final long ACCESS_TIMEOUT_MS=8000;
 private static final class AccessRequest {
  final DocumentAccessProbe.Gate.Lease lease;
  final java.lang.ref.WeakReference<Hub> owner;
  final String id,revision,request;
  final Uri uri;
  final Handler main=new Handler(Looper.getMainLooper());
  final CancellationSignal signal=new CancellationSignal();
  final java.util.concurrent.atomic.AtomicBoolean terminal=new java.util.concurrent.atomic.AtomicBoolean();
  final java.util.concurrent.atomic.AtomicBoolean cancelQueued=new java.util.concurrent.atomic.AtomicBoolean();
  final Runnable timeout;
  AccessRequest(Hub hub,DocumentAccessProbe.Gate.Lease lease,String id,String revision,String request,Uri uri){
   this.owner=new java.lang.ref.WeakReference<>(hub);this.lease=lease;this.id=id;this.revision=revision;this.request=request;this.uri=uri;
   this.timeout=()->{
    if(terminal.compareAndSet(false,true)){cancelProviderRead(this);deliverDocumentAccess(this,DocumentAccessProbe.Status.TIMEOUT);}
   };
  }
 }
 private static void cancelProviderRead(AccessRequest q){
  if(!q.cancelQueued.compareAndSet(false,true))return;
  try{ACCESS_CANCEL.execute(()->{try{q.signal.cancel();}catch(RuntimeException ignored){}});}
  catch(java.util.concurrent.RejectedExecutionException ignored){}
 }
 private void cancelDocumentAccess(){
  AccessRequest q;
  // Separate lock: destroying the Activity must not wait behind provider I/O
  // or permit a just-admitted request to arrive after this cancellation.
  synchronized(accessLock){accessDestroyed=true;q=accessRequest;accessRequest=null;}
  if(q==null)return;
  q.main.removeCallbacks(q.timeout);
  if(q.terminal.compareAndSet(false,true))cancelProviderRead(q);
  // Do not release the global lease. The provider worker releases on actual exit.
 }
 private static String accessReply(String request,String revision,DocumentAccessProbe.Status status){
  JSONObject reply=new JSONObject();put(reply,"request",request==null?"":request);put(reply,"grantRevision",revision==null?"":revision);put(reply,"status",status.code);return reply.toString();
 }
 private synchronized DocumentAccessProbe.Status accessGrantStatus(String id,String revision,Uri uri){
  try{
   JSONObject current=profile(id);
   if(current==null||!sameDocumentGrant(uri.toString(),revision,current))return DocumentAccessProbe.Status.STALE;
   if(!profileRead(current))return DocumentAccessProbe.Status.REVOKED;
   return DocumentAccessProbe.Status.CHECKING;
  }catch(RuntimeException ignored){return DocumentAccessProbe.Status.PROVIDER_ERROR;}
 }
 private static DocumentAccessProbe.Status liveAccessGrant(AccessRequest q){
  Hub hub=q.owner.get();return hub==null?DocumentAccessProbe.Status.STALE:hub.accessGrantStatus(q.id,q.revision,q.uri);
 }
 private static InputStream openAccessStream(ContentResolver resolver,AccessRequest q)throws IOException{
  // AssetFileDescriptor read-only access uses the same content provider as
  // openInputStream, with a best-effort cancellation signal for slow providers.
  android.content.res.AssetFileDescriptor fd=resolver.openAssetFileDescriptor(q.uri,"r",q.signal);
  if(fd==null)return null;
  try{return fd.createInputStream();}
  catch(IOException|RuntimeException e){try{fd.close();}catch(IOException ignored){}throw e;}
 }
 private static void deliverDocumentAccess(AccessRequest q,DocumentAccessProbe.Status status){
  q.main.post(()->{
   Hub hub=q.owner.get();if(hub==null||hub.web==null)return;
   synchronized(hub.accessLock){if(hub.accessDestroyed||hub.accessRequest!=q)return;hub.accessRequest=null;}
   // A stale completion cannot clear a newly admitted request. No document URI,
   // byte, raw provider exception, file contents or pathname cross this callback.
   hub.web.evaluateJavascript("if(typeof cabinetDocumentAccessResult==='function')cabinetDocumentAccessResult("
    +JSONObject.quote(q.request)+","+JSONObject.quote(q.revision)+","+JSONObject.quote(status.code)+")",null);
  });
 }
 private static void runDocumentAccess(ContentResolver resolver,AccessRequest q){
  DocumentAccessProbe.Status status=DocumentAccessProbe.Status.PROVIDER_ERROR;
  try{
   if(q.terminal.get())return;
   status=liveAccessGrant(q);
   if(status==DocumentAccessProbe.Status.CHECKING&&!q.terminal.get()){
    status=DocumentAccessProbe.readOne(()->openAccessStream(resolver,q));
    // Recorded grant and selected URI/revision must still match after stream is closed.
    DocumentAccessProbe.Status after=liveAccessGrant(q);
    if(after!=DocumentAccessProbe.Status.CHECKING)status=after;
   }
  }catch(RuntimeException ignored){status=DocumentAccessProbe.Status.PROVIDER_ERROR;}
  finally{
   q.main.removeCallbacks(q.timeout);
   ACCESS_PROBE_GATE.release(q.lease);
   if(q.terminal.compareAndSet(false,true))deliverDocumentAccess(q,status);
  }
 }
 @JavascriptInterface public synchronized String checkDocumentAccess(String id,String revision,String request){
  if(request==null||!request.matches("[A-Za-z0-9_-]{1,96}")||revision==null||!revision.matches("[1-9][0-9]{0,127}"))
   return accessReply("","",DocumentAccessProbe.Status.INVALID);
  try{
   synchronized(accessLock){if(accessDestroyed)return accessReply(request,revision,DocumentAccessProbe.Status.STALE);}
   JSONObject p=profile(id);
   if(p==null)return accessReply(request,revision,DocumentAccessProbe.Status.MISSING);
   if(!revision.equals(grantRevision(p)))return accessReply(request,revision,DocumentAccessProbe.Status.STALE);
   if(!profileRead(p))return accessReply(request,revision,DocumentAccessProbe.Status.REVOKED);
   DocumentAccessProbe.Gate.Lease lease=ACCESS_PROBE_GATE.tryAcquire();
   if(lease==null)return accessReply(request,revision,DocumentAccessProbe.Status.BUSY);
   AccessRequest q=null;
   try{
    // The worker receives only the app resolver and weak Activity reference.
    ContentResolver resolver=getApplicationContext().getContentResolver();
    q=new AccessRequest(this,lease,id,revision,request,Uri.parse(p.optString("uri")));
    synchronized(accessLock){
     if(accessDestroyed){ACCESS_PROBE_GATE.release(lease);return accessReply(request,revision,DocumentAccessProbe.Status.STALE);}
     accessRequest=q;
    }
    final AccessRequest work=q;
    Thread worker=new Thread(()->runDocumentAccess(resolver,work),"nightshift-document-check");worker.setDaemon(true);
    String launched=accessReply(request,revision,DocumentAccessProbe.Status.CHECKING);
    q.main.postDelayed(q.timeout,ACCESS_TIMEOUT_MS);
    worker.start();
    return launched;
   }catch(RuntimeException|Error e){
    if(q!=null){q.terminal.set(true);q.main.removeCallbacks(q.timeout);}
    synchronized(accessLock){if(accessRequest==q)accessRequest=null;}
    ACCESS_PROBE_GATE.release(lease);
    if(e instanceof Error)throw (Error)e;
    return accessReply(request,revision,DocumentAccessProbe.Status.PROVIDER_ERROR);
   }
  }catch(RuntimeException ignored){return accessReply(request,revision,DocumentAccessProbe.Status.PROVIDER_ERROR);}
 }
 private long documentSize(Uri u){
  try(Cursor c=getContentResolver().query(u,new String[]{OpenableColumns.SIZE},null,null,null)){
   if(c!=null&&c.moveToFirst()&&!c.isNull(0)){long n=c.getLong(0);if(n>=0)return n;}
  }catch(RuntimeException ignored){}return -1;
 }
 @JavascriptInterface public String inspectVisual(String id){
  JSONObject p=profile(id),result=new JSONObject();
  if(p==null||!profileRead(p)){put(result,"error","Document grant unavailable");return result.toString();}
  Uri u=Uri.parse(p.optString("uri"));String revision=grantRevision(p);
  try{
   long size=GrantRevision.size(documentSize(u));String name=p.optString("file");int limit=RomHeader.prefixLimit(name),bytes=0;
   RomHeader.Match m=RomHeader.filenameOnly(name);
   // Archive/disc labels are explicitly extension-only: no provider stream,
   // archive decompression, disc scan, or emulation performed.
   if(m==null){
    byte[] prefix;
    try(InputStream in=getContentResolver().openInputStream(u)){
     if(in==null)throw new IOException("Provider returned no stream");
     prefix=RomHeader.prefix(in,limit);
    }
    bytes=prefix.length;if(size<bytes)size=-1;if(size<0&&bytes<limit)size=bytes;
    m=RomHeader.inspect(prefix,size);
   }
   put(result,"format",m.format);put(result,"family",m.family);put(result,"status",m.status);put(result,"title",m.title);put(result,"product",m.product);put(result,"region",m.region);put(result,"detail",m.detail);put(result,"canPreview",m.canPreview);put(result,"reason",m.reason);put(result,"prefixBytes",bytes);put(result,"size",size<0?JSONObject.NULL:Long.valueOf(size));put(result,"grantRevision",revision);put(result,"at",System.currentTimeMillis());
   synchronized(this){
    JSONObject current=profile(id);
    if(!sameDocumentGrant(u.toString(),revision,current)||!profileRead(current)){
     JSONObject stale=new JSONObject();put(stale,"error","Document selection changed; inspect the current grant again.");put(stale,"grantRevision",revision);return stale.toString();
    }
    put(current,"grantRevision",revision);put(current,"size",size);put(current,"header",result);persist(current);
   }
  }catch(IOException|RuntimeException e){put(result,"error","Unable to read header; check document access.");}
  return result.toString();
 }
 @JavascriptInterface public String previewNesTiles(String id){
  JSONObject p=profile(id),result=new JSONObject();
  if(p==null||!profileRead(p)){put(result,"error","Document grant unavailable");return result.toString();}
  String uri=p.optString("uri"),revision=grantRevision(p);
  try(InputStream in=getContentResolver().openInputStream(Uri.parse(uri))){
   if(in==null)throw new IOException("Provider returned no stream");
   byte[] pixels=NesVisual.pixels(in);
   synchronized(this){JSONObject current=profile(id);if(!sameDocumentGrant(uri,revision,current)||!profileRead(current)){put(result,"error","Document selection changed; preview the current grant again.");return result.toString();}}
   put(result,"grantRevision",revision);put(result,"width",128);put(result,"height",256);put(result,"pixels",android.util.Base64.encodeToString(pixels,android.util.Base64.NO_WRAP));
  }catch(IOException e){put(result,"error",trimmed(e.getMessage(),"Document is unsupported or truncated.",160));}
  catch(RuntimeException e){put(result,"error","Unable to read the local document; relink to retry.");}
  return result.toString();
 }
 @JavascriptInterface public String previewVerifiedSprite(String id){
  JSONObject p=profile(id),result=new JSONObject();
  if(p==null||!profileRead(p)){put(result,"error","Document grant unavailable");return result.toString();}
  String uri=p.optString("uri"),revision=grantRevision(p);put(result,"grantRevision",revision);
  try{
   long size=documentSize(Uri.parse(uri));
   if(!RomSpriteRecipes.supportsSize(size)){put(result,"error","No verified local sprite recipe for this document size.");return result.toString();}
   RomSpriteRecipes.Sprite sprite;
   try(InputStream in=getContentResolver().openInputStream(Uri.parse(uri))){
    if(in==null)throw new IOException("Provider returned no stream");
    sprite=RomSpriteRecipes.sprite(in,size);
   }
   synchronized(this){
    JSONObject current=profile(id);
    if(!sameDocumentGrant(uri,revision,current)||!profileRead(current)){put(result,"error","Document selection changed; verify the current grant again.");return result.toString();}
   }
   if(sprite==null){put(result,"error","No exact verified sprite recipe for this cartridge revision.");return result.toString();}
   put(result,"width",sprite.width);put(result,"height",sprite.height);put(result,"label",sprite.label);put(result,"palette",sprite.palette);
   if(sprite.rgb!=null)put(result,"rgb",android.util.Base64.encodeToString(sprite.rgb,android.util.Base64.NO_WRAP));
   put(result,"pixels",android.util.Base64.encodeToString(sprite.pixels,android.util.Base64.NO_WRAP));
  }catch(IOException|RuntimeException e){put(result,"error","Unable to verify the local document. Relink or try again.");}
  return result.toString();
 }
 @JavascriptInterface public String apps(){
  JSONObject names=new JSONObject();PackageManager pm=getPackageManager();
  for(ResolveInfo r:pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER),0)){
   if(r.activityInfo==null)continue;String k=r.activityInfo.packageName;
   if(!k.equals(getPackageName()))put(names,k,r.loadLabel(pm).toString());
  }
  return names.toString();
 }
 @JavascriptInterface public void launch(String k){runOnUiThread(()->{
  if(k==null||k.equals(getPackageName())||!json(apps()).has(k)){report("This app is no longer available.","error");return;}
  try{Intent i=getPackageManager().getLaunchIntentForPackage(k);if(i==null)throw new ActivityNotFoundException();startActivity(i);}
  catch(ActivityNotFoundException|SecurityException|IllegalArgumentException e){report("Could not open this installed app.","error");}
 });}
}
