import {createContext,useContext} from 'react';
export const ProfileLanguageContext=createContext<(text:string)=>string>(text=>text);
export const useProfileText=()=>useContext(ProfileLanguageContext);
