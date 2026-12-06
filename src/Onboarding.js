import React,{useEffect,useState} from 'react';
import {ImageBackground,Pressable,View} from 'react-native';
import {emailAuth,isoBirth,lookupCep,saveProfile,socialAuth} from './auth';
import {Bar,Body,Brand,Btn,C,Field,Icon,Item,S,T,photos} from './ui';

export function Welcome({go}) {
 return <ImageBackground source={photos.cover} resizeMode="cover" imageStyle={{width:"100%",height:"100%"}} style={{flex:1}}>
 <View style={{position:'absolute',top:0,bottom:0,left:0,right:0,backgroundColor:'#04090765'}}/>
 <View style={{flex:1,justifyContent:'flex-end',padding:24,paddingBottom:26,gap:12}}>
 <View style={{flex:1,justifyContent:'center',gap:18,paddingTop:75}}><Brand size={55}/><T center bold size={16}>MOVIMENTO QUE TE LEVA{'\n'}MAIS LONGE.</T></View>
 <Btn label="Começar agora" onPress={()=>go('account')}/><Btn label="Já tenho uma conta" kind="outline" style={{backgroundColor:'#07100ccc'}} onPress={()=>go('account',{login:true})}/>
 </View></ImageBackground>;
}
export function Account({ go, params, notice }) {
  const login = params?.login;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function authenticate(provider) {
    if (busy) return;

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();
    const validEmail = /^\S+@\S+\.\S+$/.test(trimmedEmail);

    if (!provider && ((!login && !trimmedName) || !validEmail || password.length < 6)) {
      notice(
        'Confira os campos',
        'Use um e-mail válido e uma senha com pelo menos 6 caracteres.'
      );
      return;
    }

    setBusy(true);

    try {
      if (provider) {
        await socialAuth(provider);
      } else {
        const session = await emailAuth({
          login,
          name: trimmedName,
          email: trimmedEmail,
          password,
        });

        if (!login && !session) {
          notice(
            'Confirme seu e-mail',
            'Abra o link que enviamos neste mesmo celular ou navegador para completar o perfil.'
          );
        }
      }
    } catch (error) {
      notice('Não foi possível entrar', error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Body style={{ justifyContent: 'center', gap: 8 }}>
      <Brand size={39} />

      <View style={{ marginVertical: 6, gap: 2 }}>
        <T bold center size={21}>
          {login ? 'Entre na sua conta' : 'Crie sua conta'}
        </T>
        <T center color={C.muted}>
          {login ? 'Bem-vindo de volta.' : 'Comece sua jornada hoje.'}
        </T>
      </View>

      {[
        ['Google', 'white', 'google'],
        ['Apple', 'black', 'apple'],
        ['Facebook', 'blue', 'facebook'],
      ].map(([label, kind, icon]) => (
        <Btn
          key={label}
          label={`Continuar com ${label}`}
          kind={kind}
          icon={icon}
          style={{ minHeight: 37 }}
          onPress={() => authenticate(icon)}
        />
      ))}

      <View style={[S.row, { marginVertical: 4 }]}>
        <View style={{ flex: 1, height: 1, backgroundColor: C.line }} />
        <T size={11}>OU</T>
        <View style={{ flex: 1, height: 1, backgroundColor: C.line }} />
      </View>

      {!login && (
        <Field
          placeholder="Nome completo"
          value={name}
          onChangeText={setName}
          autoComplete="name"
        />
      )}

      <Field
        placeholder="E-mail"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />

      <Field
        placeholder="Senha"
        value={password}
        onChangeText={setPassword}
        secure
        autoComplete={login ? 'current-password' : 'new-password'}
      />

      <Btn
        label={busy ? 'Aguarde…' : login ? 'Entrar' : 'Criar conta'}
        onPress={() => authenticate()}
        style={{ marginTop: 4 }}
      />

      {login ? (
        <Pressable onPress={() => go('account')}>
          <T center color={C.green}>Criar conta</T>
        </Pressable>
      ) : (
        <>
          <Pressable onPress={() => go('account', { login: true })}>
            <T center color={C.green}>Fazer Login</T>
            </Pressable>

          <T center size={11} color={C.muted}>
            Ao criar sua conta, você concorda com os{'\n'}
            <T color={C.green} size={11}>
              Termos de Uso e Política de Privacidade.
            </T>
          </T>
        </>
      )}
    </Body>
  );
}
function Step({step,back,title,sub,children,footer}){
 return <Body style={{paddingTop:12,gap:14}}>
 <View style={S.row}><Pressable accessibilityLabel="Voltar" hitSlop={10} onPress={back}><Icon name="arrow-left" size={19}/></Pressable><Bar value={step*33.34} style={S.fill}/><T size={10} color={C.muted}>{step} de 3</T></View>
 <View style={{gap:4,marginTop:9}}><T size={22} bold>{title}</T><T color={C.muted}>{sub}</T></View>
 {children}<View style={S.fill}/>{footer}
 </Body>;
}
const states='AC AL AP AM BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO'.split(' ');
const digits=(text)=>text.replace(/\D/g,'');
const cepMask=(value)=>value.length>5?value.slice(0,5)+'-'+value.slice(5):value;
const birthMask=(value)=>digits(value).slice(0,8).replace(/^(\d{2})(\d)/,'$1/$2').replace(/^(\d{2}\/\d{2})(\d)/,'$1/$2');

export function Initial({go,back,user,update,notice}){
 const [form,setForm]=useState(user),[lookup,setLookup]=useState({}),[saving,setSaving]=useState(false);
 const set=(key)=>(value)=>setForm(prev=>({...prev,[key]:value}));
 const cep=digits(form.cep||'');
 useEffect(()=>{
  if(cep.length!==8)return;
  let current=true;
  const timer=setTimeout(async()=>{
   setLookup({cep,pending:true});
   try{
    const address=await lookupCep(cep);
    if(!current)return;
    const fields={street:address.street||'',neighborhood:address.neighborhood||'',city:address.city||'',state:address.state||''};
    setForm(prev=>digits(prev.cep||'')===cep?{...prev,...fields}:prev);
    setLookup({cep,message:Object.values(fields).every(Boolean)?'Endereço encontrado. Informe o número.':'CEP encontrado. Preencha o número e os dados que faltam.',filled:fields});
   }catch(error){
    if(current)setLookup({cep,message:error.message+' Preencha o endereço manualmente.'});
   }
  },350);
  return ()=>{current=false;clearTimeout(timer);};
 },[cep]);
 const status=lookup.cep===cep?lookup:{};
 const lock=(field)=>Boolean(status.filled?.[field]);
 function changeCep(value){
  const next=digits(value).slice(0,8);
  setForm(prev=>{
   if(digits(prev.cep||'')===next)return prev;
   return {...prev,cep:next,street:'',number:'',neighborhood:'',city:'',state:''};
  });
 }
 async function submit(){
  if(saving)return;
  if(!isoBirth(form.birth)||cep.length!==8||!states.includes(form.state)||['street','number','neighborhood','city'].some(key=>!form[key]?.trim())){
   notice('Confira os campos','Informe uma data de nascimento válida e o endereço completo. Para imóvel sem número, use S/N.');
   return;
  }
  setSaving(true);
  try{
   await saveProfile(form);
   update(form);go('goals');
  }catch(error){notice('Não foi possível salvar o perfil',error.message);}
  finally{setSaving(false);}
 }
 return <Step step={1} back={back} title="Complete seu perfil" sub="Isso nos ajuda a criar uma experiência personalizada." footer={<Btn label={saving?'Salvando…':'Continuar'} onPress={submit}/>}>
 <Field label="Data de nascimento" placeholder="dd/mm/aaaa" value={form.birth||''} onChangeText={value=>set('birth')(birthMask(value))} keyboardType="number-pad" maxLength={10}/>
 <View style={S.row}>{['Masculino','Feminino','Outro'].map(g=><Pressable key={g} onPress={()=>set('gender')(g)} style={[S.card,{flex:1,padding:8,borderColor:form.gender===g?C.green:C.line}]}><T center size={12}>{g}</T></Pressable>)}</View>
 <View style={S.row}><Field label="Altura" placeholder="Ex. 1,80 m" style={S.fill} value={form.height} onChangeText={set('height')}/><Field label="Peso" placeholder="Ex. 75 kg" style={S.fill} value={form.weight} onChangeText={set('weight')}/></View>
 <Field label="CEP" placeholder="00000-000" value={cepMask(cep)} keyboardType="number-pad" onChangeText={changeCep} maxLength={9}/>
 {status.pending&&<T size={12} color={C.muted}>Consultando os Correios…</T>}
 {status.message&&<T size={12} color={C.muted}>{status.message}</T>}
 <Field label="Logradouro" placeholder="Rua, avenida…" value={form.street||''} onChangeText={set('street')} editable={!lock('street')} maxLength={180}/>
 <View style={S.row}><Field label="Número" placeholder="Ex. 123 ou S/N" style={S.fill} value={form.number||''} onChangeText={set('number')} maxLength={24}/><Field label="Bairro" placeholder="Bairro" style={S.fill} value={form.neighborhood||''} onChangeText={set('neighborhood')} editable={!lock('neighborhood')} maxLength={120}/></View>
 <View style={S.row}><Field label="Cidade" placeholder="Cidade" style={S.fill} value={form.city||''} onChangeText={set('city')} editable={!lock('city')} maxLength={120}/><Field label="Estado" placeholder="UF" style={{width:76}} value={form.state||''} onChangeText={value=>set('state')(value.toUpperCase().replace(/[^A-Z]/g,''))} editable={!lock('state')} autoCapitalize="characters" maxLength={2}/></View>
 </Step>;
}
const goals=[['scale-bathroom','Emagrecimento'],['heart-pulse','Mais saúde'],['run','Corrida de rua'],['medal-outline','Performance'],['meditation','Bem-estar mental'],['trophy-outline','Participar de provas'],['account-group-outline','Socializar e fazer parte da comunidade']];
export function Goals({go,back,user,update}){
 const [items,setItems]=useState(user.goals||['Corrida de rua']);
 return <Step step={2} back={back} title="Seus objetivos" sub="Selecione até 3 opções." footer={<Btn label="Continuar" onPress={()=>{update({goals:items});go('devices');}}/>}>
 <View style={{gap:7}}>{goals.map(([icon,title])=><Item key={title} icon={icon} title={title} tint={items.includes(title)?C.green:C.muted} selected={items.includes(title)} end={items.includes(title)&&<Icon name="check-circle" size={18} color={C.green}/>} onPress={()=>setItems(prev=>prev.includes(title)?prev.filter(x=>x!==title):prev.length<3?[...prev,title]:prev)}/>)}</View>
 </Step>;
}
const devices=[['apple','Apple Watch','#fff'],['watch-variant','Garmin','#fff'],['human','Samsung Health','#70e7c2'],['triangle-outline','Strava','#fc6834'],['hexagon-multiple-outline','Coros','#f04149'],['compass-outline','Suunto','#fff']];
export function Devices({go,back,notice}){
 return <Step step={3} back={back} title="Conecte seus dispositivos" sub="Sincronize suas atividades automaticamente." footer={<Pressable onPress={()=>go('ready')} style={{padding:14}}><T center bold>Pular por enquanto</T></Pressable>}>
 <View style={{gap:8}}>{devices.map(([icon,title,tint])=><Item key={title} icon={icon} title={title} tint={tint} end={<Icon name="chevron-right" size={18}/>} onPress={()=>notice(title,'Integração apresentada em modo de demonstração.')}/>)}</View>
 </Step>;
}
export function Ready({go}){
 return <Body scroll={false} style={{justifyContent:'flex-end',paddingBottom:19}}>
 {Array.from({length:17},(_,i)=><View key={i} pointerEvents="none" style={{position:'absolute',left:((i*41+6)%92)+'%',top:((i*23+5)%82)+'%',width:5,height:5+i%4*3,backgroundColor:['#91fc84','#54ba4f','#d5e876'][i%3],borderRadius:1,transform:[{rotate:(i*29)+'deg'}]}}/>)}
 <View style={{flex:1,alignItems:'center',justifyContent:'center',gap:15}}><View style={[S.center,{width:76,height:76,borderRadius:38,backgroundColor:C.green}]}><Icon name="check" color="#081509" size={52}/></View><T bold center size={26}>Tudo pronto!</T><T center size={18}>Bem-vindo ao{'\n'}<T color={C.green} size={21} bold>CLUBE HEALTH!</T></T><T color={C.muted} center>Agora é só se movimentar{'\n'}e fazer parte de algo maior.</T></View>
 <Btn label="Ir para o app" onPress={()=>go('home')}/>
 </Body>;
}
