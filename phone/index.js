import {registerRootComponent} from 'expo'
import React, {useEffect,useState} from 'react'
import {View,Text,Pressable,ScrollView,Modal,StyleSheet} from 'react-native'
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context'
import {StatusBar} from 'expo-status-bar'
import AsyncStorage from '@react-native-async-storage/async-storage'
import Svg,{Polygon,Line,Polyline} from 'react-native-svg'
import samples from './samples.json'

const labels={right:'Derecha',left:'Izquierda',aligned:'Coincidente',rotated:'Girado',image:'Sin calibrar',scale:'Sin escala',old:'Revisión anterior'}
const sections=['Obra','Planos','Escanear','Hallazgos']
const key='sentry-preview-local-v1'
const mm=x=>(x>0?'+':'')+x.toFixed(1)+' mm'
function Button({title,onPress,selected=false,compact=false}){
  return <Pressable accessibilityRole="button" accessibilityState={{selected}} onPress={onPress}
    style={({pressed})=>[s.button,compact&&s.compact,selected&&s.active,pressed&&{opacity:0.7}]}>
    <Text style={[s.label,compact&&{fontSize:13},selected&&{color:'#102835'}]}>{title}</Text>
  </Pressable>
}
function Wall({data}){
  const [angle,rotate]=useState(45)
  const theta=angle*Math.PI/180
  const project=points=>points.map(([x,y,z])=>[
    160+.07*(x*Math.cos(theta)+(y-1500)*Math.sin(theta)),
    115-.061*(z-1300)-.022*(-x*Math.sin(theta)+(y-1500)*Math.cos(theta))
  ].join(',')).join(' ')
  const offset=data.corner_mm[data.worst]
  const end=160+offset*1.7
  const base=end-Math.sign(offset)*8
  return <>
    <Text style={s.body}>A {mm(data.corner_mm[0])} · B {mm(data.corner_mm[1])}</Text>
    <Svg width="100%" height={245} viewBox="0 0 320 265" accessibilityLabel="Plano translúcido y muro observado">
      <Polygon points={project(data.observed)} fill="#ef9958" fillOpacity={0.65} stroke="#ffb775" strokeWidth={2}/>
      <Polygon points={project(data.approved)} fill="#38ebbe" fillOpacity={0.3} stroke="#81ffe2" strokeWidth={2} strokeDasharray="8 4"/>
      <Line x1={160} x2={160} y1={232} y2={263} stroke="#81ffe2" strokeWidth={3}/>
      {offset!==0 && <><Line x1={end} x2={end} y1={232} y2={263} stroke="#ffb775" strokeWidth={3}/>
        <Polyline points={'160,247 '+end+',247 '+base+',241 '+end+',247 '+base+',253'} fill="none" stroke="white" strokeWidth={2}/></>}
    </Svg>
    <Text style={s.body}>Detalle ampliado · {mm(offset)} · +X hacia la derecha de A a B</Text>
    <Text style={s.muted}>Verde discontinuo · plano aprobado. Naranja · muestra observada.</Text>
    <Button title="Girar vista" onPress={()=>rotate((angle+30)%360)}/>
  </>
}
function App(){
  const [page,setPage]=useState('Obra')
  const [sample,select]=useState('right')
  const [records,setRecords]=useState(null)
  const [warning,show]=useState(null)
  const [error,fail]=useState(false)
  useEffect(()=>{
    AsyncStorage.getItem(key).then(value=>{
      const list=JSON.parse(value||'[]')
      if(!Array.isArray(list)||!list.every(k=>k==='R3'||samples[k]?.review))throw Error()
      setRecords(list)
      if(list.length)show(list[0])
    }).catch(()=>fail(true))
  },[])
  async function pause(id){
    if(!records||error)return
    const next=[...new Set([...records,id])]
    setRecords(next)
    show(id)
    try{await AsyncStorage.setItem(key,JSON.stringify(next))}catch{fail(true)}
  }
  const data=samples[sample]
  const reason=warning==='R3'?'Plano obsoleto R3. La revisión aprobada es R4.':samples[warning]?.reason
  const paused=error||!records||records.length>0
  return <SafeAreaProvider><SafeAreaView style={s.app}>
    <StatusBar style="light"/>
    <View style={s.header}><Text style={s.logo}>SENTRY</Text><Text style={s.muted}>PRUEBA LOCAL</Text></View>
    <ScrollView key={page} contentContainerStyle={s.content}>
      <Text accessibilityRole="header" style={s.title}>{page}</Text>
      <Text style={s.muted}>Norte · Pasillo · EL-01 · R4</Text>
      {error&&<Text style={s.warning}>Almacenamiento no disponible. Revisión sin verificar.</Text>}
      {page==='Obra'&&<>
        <View style={s.card}><Text style={s.kicker}>PLANO VIGENTE</Text><Text style={s.title}>R4</Text>
          <Text style={s.body}>{paused?'Confirmación en pausa':'Sin confirmación de obra'}</Text>
          <Text style={s.muted}>Modelo sintético sin conexión a obra. Sin evidencia real.</Text></View>
        <Button title="Comparar muro M-01" selected onPress={()=>setPage('Escanear')}/>
        <Button title="Consultar revisiones" onPress={()=>setPage('Planos')}/>
      </>}
      {page==='Planos'&&<>
        <View style={s.card}><Text style={s.kicker}>REFERENCIA DE PRUEBA</Text>
          <Text style={s.body}>EL-01 · Muro M-01 · R4 vigente</Text>
          <Text style={s.muted}>La carga DXF y la aprobación solo están en el servidor local de trabajo.</Text></View>
        <Button title="Abrir R3 obsoleta" onPress={()=>pause('R3')}/>
      </>}
      {page==='Escanear'&&<>
        <Text style={s.warning}>Muro M-01 · Simulación sin cámara</Text>
        <ScrollView horizontal contentContainerStyle={s.choices}>
          {Object.keys(labels).map(id=><Button key={id} selected={id===sample} title={labels[id]} onPress={()=>select(id)}/>)}
        </ScrollView>
        {data.measurement?<Wall data={data.measurement}/>:<Text style={s.title}>No calculable</Text>}
        <Text style={s.body}>{data.reason}</Text>
        {data.review&&<Button selected title="Registrar revisión local" onPress={()=>pause(sample)}/>}
      </>}
      {page==='Hallazgos'&&<>
        <Text style={s.body}>{records?.length?'Pendientes en este dispositivo':'Sin avisos locales registrados'}</Text>
        {records?.map(id=><Button key={id} title={id==='R3'?'Plano obsoleto R3':'Muro · '+labels[id]} onPress={()=>show(id)}/>)}
        <Text style={s.muted}>La decisión corresponde al encargado. Esta vista no envía avisos ni permite autorizar trabajos.</Text>
      </>}
    </ScrollView>
    <View style={s.nav}>{sections.map(title=><Button compact key={title} title={title} selected={page===title} onPress={()=>setPage(title)}/>)}</View>
    <Modal transparent visible={!!warning} onRequestClose={()=>show(null)} animationType="none">
      <View style={s.backdrop}><ScrollView style={s.modal} contentContainerStyle={s.content} accessibilityViewIsModal>
        <Text style={s.title} accessibilityRole="alert">Pausa: requiere revisión</Text>
        <Text style={s.warning}>{reason}</Text>
        <Text style={s.body}>Norte · Pasillo · EL-01 · {warning==='R3'?'R3 en uso':'M-01 · R4 en uso'} · R4 aprobada</Text>
        <Text style={s.body}>Sin fecha ni hora de evidencia real. Encargado de obra · Luz (prueba).</Text>
        <Text style={s.muted}>Aviso solo local. Cerrar esta ventana no resuelve la revisión ni autoriza trabajos.</Text>
        <Button selected title="Volver sin resolver" onPress={()=>show(null)}/>
      </ScrollView></View>
    </Modal>
  </SafeAreaView></SafeAreaProvider>
}
const s=StyleSheet.create({
 app:{flex:1,backgroundColor:'#0b1c29'},header:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',padding:18},
 logo:{color:'#89f1d5',fontWeight:'800',letterSpacing:3,fontSize:18},kicker:{fontWeight:'700',letterSpacing:1,color:'#89f1d5'},
 title:{color:'white',fontSize:29,fontWeight:'700'},body:{color:'#fff',fontSize:17,lineHeight:24},
 muted:{color:'#bdd2dd',fontSize:14,lineHeight:21},warning:{color:'#ffda99',fontSize:17,lineHeight:24},
 content:{padding:18,gap:14},card:{padding:20,gap:12,backgroundColor:'#173849',borderRadius:22},
 button:{backgroundColor:'#214255',borderRadius:14,minHeight:50,padding:12,justifyContent:'center'},
 label:{color:'#e4f3fd',fontSize:16,fontWeight:'600',textAlign:'center'},active:{backgroundColor:'#86f1d8'},
 choices:{gap:8},compact:{flex:1,paddingHorizontal:1,minHeight:56},
 nav:{flexDirection:'row',gap:4,padding:8,borderTopWidth:1,borderTopColor:'#426172'},
 backdrop:{flex:1,justifyContent:'center',alignItems:'center',backgroundColor:'#081521df',padding:14},
 modal:{flexGrow:0,maxHeight:'84%',width:'100%',maxWidth:440,borderRadius:26,backgroundColor:'#19384cf7',borderWidth:2,borderColor:'#ffda99'}
})
registerRootComponent(App)
