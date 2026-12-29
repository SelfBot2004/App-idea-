package uk.nightshift.arcade;
import android.app.*;
import android.os.*;
import android.content.*;
import android.content.pm.*;
import android.net.Uri;
import android.database.Cursor;
import android.view.*;
import android.webkit.*;
import org.json.*;
import java.util.*;

public class Hub extends Activity {
 WebView web;
 SharedPreferences games;
 protected void onCreate(Bundle b){
  super.onCreate(b);
  games=getSharedPreferences("doors",0);
  web=new WebView(this);
  web.getSettings().setJavaScriptEnabled(true);
  web.getSettings().setDomStorageEnabled(true);
  web.getSettings().setAllowFileAccess(false);
  web.getSettings().setAllowContentAccess(false);
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
  });
  web.setWebChromeClient(new WebChromeClient(){
   public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb,FileChooserParams p){
    if(callback!=null)callback.onReceiveValue(null);
    callback=cb;
    startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE,true),2);
    return true;
   }
  });
  web.addJavascriptInterface(this,"Station");
  setContentView(web);
  web.loadUrl("file:///android_asset/index.html");
 }
 ValueCallback<Uri[]> callback;
 public void onWindowFocusChanged(boolean focus){
  super.onWindowFocusChanged(focus);
  if(focus)getWindow().getDecorView().setSystemUiVisibility(5894);
 }
 public void onBackPressed(){web.evaluateJavascript("back()",null);}
 @JavascriptInterface public void pick(){runOnUiThread(()->startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE),1));}
 protected void onActivityResult(int req,int code,Intent data){
  super.onActivityResult(req,code,data);
  if(req==2 && callback!=null){
   ArrayList<Uri> list=new ArrayList<>();
   if(code==RESULT_OK && data!=null){
    ClipData c=data.getClipData();
    if(c!=null)for(int i=0;i<c.getItemCount();i++)list.add(c.getItemAt(i).getUri());
    else if(data.getData()!=null)list.add(data.getData());
   }
   callback.onReceiveValue(list.isEmpty()?null:list.toArray(new Uri[0]));callback=null;return;
  }
  if(req!=1||code!=RESULT_OK||data==null||data.getData()==null)return;
  Uri u=data.getData();
  try{
   getContentResolver().takePersistableUriPermission(u,Intent.FLAG_GRANT_READ_URI_PERMISSION);
   String name=u.getLastPathSegment();
   try(Cursor c=getContentResolver().query(u,new String[]{"_display_name"},null,null,null)){
    if(c!=null&&c.moveToFirst())name=c.getString(0);
   }
   games.edit().putString(u.toString(),name).apply();
   web.evaluateJavascript("library()",null);
  }catch(Exception e){error();}
 }
 void error(){runOnUiThread(()->android.widget.Toast.makeText(this,"Cannot open here. Check file access or install a compatible emulator.",1).show());}
 @JavascriptInterface public String titles(){return new JSONObject(games.getAll()).toString();}
 @JavascriptInterface public void forget(String id){
  if(!games.contains(id))return;
  games.edit().remove(id).apply();
  try{getContentResolver().releasePersistableUriPermission(Uri.parse(id),1);}catch(Exception ignored){}
 }
 @JavascriptInterface public void play(String id){
  if(!games.contains(id))return;
  runOnUiThread(()->{
   try{
    Uri u=Uri.parse(id);
    Intent i=new Intent(Intent.ACTION_VIEW).setDataAndType(u,getContentResolver().getType(u)).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
    startActivity(Intent.createChooser(i,"Open with emulator"));
   }catch(Exception e){error();}
  });
 }
 @JavascriptInterface public String apps(){
  JSONObject names=new JSONObject();
  PackageManager pm=getPackageManager();
  for(ResolveInfo r:pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER),0)){
   String k=r.activityInfo.packageName;
   if(!k.equals(getPackageName()))try{names.put(k,r.loadLabel(pm).toString());}catch(Exception ignored){}
  }
  return names.toString();
 }
 @JavascriptInterface public void launch(String k){
  runOnUiThread(()->{try{startActivity(getPackageManager().getLaunchIntentForPackage(k));}catch(Exception e){error();}});
 }
}
