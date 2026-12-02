import ctypes, numpy as np, espeakng_loader as e
lib=ctypes.CDLL(e.get_library_path())
buf=[]
CB=ctypes.CFUNCTYPE(ctypes.c_int,ctypes.POINTER(ctypes.c_short),ctypes.c_int,ctypes.c_void_p)
def cb(w,n,ev):
    if w and n>0: buf.append(np.ctypeslib.as_array(w,shape=(n,)).copy())
    return 0
_cb=CB(cb)
sr=lib.espeak_Initialize(1,0,e.get_data_path().encode(),0)
lib.espeak_SetSynthCallback(_cb)
def synth(text,voice=b'es-419'):
    buf.clear(); lib.espeak_SetVoiceByName(voice)
    b=text.encode('utf8'); lib.espeak_Synth(b,len(b)+1,0,0,0,1,None,None); lib.espeak_Synchronize()
    return (np.concatenate(buf).astype(np.float32)/32768.0) if buf else np.zeros(1,np.float32), sr
if __name__=='__main__':
    import soundfile as sf
    x,s=synth('Agenda tu entrevista en bloques de treinta minutos.'); print(len(x)/s,s)
