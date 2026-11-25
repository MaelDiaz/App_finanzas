import {getAll,put,remove} from "./database.js";
import {uid} from "./transactions.js";
export async function listCategories(){return (await getAll("categories")).sort((a,b)=>a.name.localeCompare(b.name,"es"));}
export async function saveCategory(c){return put("categories",{...c,id:c.id||uid(),budget:Math.max(0,Number(c.budget)||0)});}
export async function deleteCategory(id){return remove("categories",id);}
export async function seedCategories(){
  const existing=await listCategories();if(existing.length)return;
  for(const [name,budget] of [["Alimentación",1500],["Transporte",1000],["Hogar",1000],["Lua",700],["Personal",500]])await saveCategory({name,budget});
}