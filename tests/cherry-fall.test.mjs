import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Matrix4,Scene,Vector3} from 'three';
import {cherryFall} from '../scenery.js';
test('cherry petals fall and drift in world space, in a single optional batch',()=>{
 const world=new Scene(),land=new Scene(),eye=new Vector3(0,4,0);
 const {object,update}=cherryFall(world,land,{compact:true});
 assert.ok(object.isInstancedMesh&&object.count<100);
 assert.equal(object.visible,false);
 update(0,eye,true,1);
 let falling=0,drifting=0;
 const matrix=new Matrix4(),previous=[];
 for(let i=0;i<object.count;i++){
  object.getMatrixAt(i,matrix);
  previous.push(new Vector3().setFromMatrixPosition(matrix));
 }
 update(.45,eye,true,0);
 for(let i=0;i<object.count;i++){
  object.getMatrixAt(i,matrix);
  const current=new Vector3().setFromMatrixPosition(matrix);
  if(current.y<previous[i].y)falling++;
  if(Math.abs(current.x-previous[i].x)>.01)drifting++;
 }
 assert.ok(falling>85&&drifting>70);
 assert.notEqual(object.material.color.getHex(),0xffffff);
 update(.45,eye,false,1);
 assert.equal(object.visible,false);
});
