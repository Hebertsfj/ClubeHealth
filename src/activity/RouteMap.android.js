import React, {useState} from 'react';
import {Image, Linking, Pressable, StyleSheet, View} from 'react-native';
import Svg, {Circle, Polyline} from 'react-native-svg';
import {C, S, T} from '../ui';
import {project, tileSize, viewportFor, visibleTiles} from './tiles';

const tileHeaders = {'User-Agent': 'ClubeHealth-Android/1.0'};

export default function RouteMap({segments, height, fit = false}) {
  const [width, setWidth] = useState(0);
  const [tileError, setTileError] = useState(false);
  const points = segments.flat();
  const hasPosition = points.length > 0;

  function renderMap() {
    const viewport = viewportFor(points, width, height, fit);
    const tiles = visibleTiles(viewport, width, height);
    function screenPoint(point) {
      const projected = project(point, viewport.zoom);
      return {x: projected.x - viewport.left, y: projected.y - viewport.top};
    }

    const start = screenPoint(points[0]);
    const end = screenPoint(points[points.length - 1]);
    return <>
      {tiles.map(tile => <Image key={tile.id} source={{uri: tile.url, headers: tileHeaders}}
        fadeDuration={0} resizeMode="stretch"
        onError={() => setTileError(true)} onLoad={() => setTileError(false)}
        style={{position:'absolute', width:tileSize, height:tileSize, left:tile.left, top:tile.top}}/>)}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width={width} height={height}>
          {segments.map((segment, i) => segment.length > 1 &&
            <Polyline key={i} points={segment.map(point => {
              const {x, y} = screenPoint(point);
              return x + ',' + y;
            }).join(' ')} fill="none" stroke="#20983c" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round"/>)}
          <Circle cx={start.x} cy={start.y} r={7} fill="#c0ffc2" stroke="#155e2b" strokeWidth={2}/>
          {points.length > 1 && <Circle cx={end.x} cy={end.y} r={6} fill="#91fc84" stroke="#155e2b" strokeWidth={2}/>}
        </Svg>
      </View>
      {tileError && <T size={11} style={styles.notice}>Mapa-base indisponível. O trajeto por GPS continua visível.</T>}
      <Pressable accessibilityRole="link" style={styles.attribution}
        onPress={() => Linking.openURL('https://www.openstreetmap.org/copyright').catch(() => {})}>
        <T size={10} color="#17201d">© OpenStreetMap</T>
      </Pressable>
    </>;
  }

  return <View accessibilityLabel="Mapa do percurso" onLayout={event => setWidth(event.nativeEvent.layout.width)}
    style={[S.hero,S.center,{height,backgroundColor:hasPosition?'#293734':C.card}]}>
    {hasPosition ? width > 0 && renderMap() :
      <T color={C.muted} center>{fit?'Nenhuma posição GPS registrada nesta atividade.':'O mapa aparece quando o GPS encontra sua posição.'}</T>}
  </View>;
}

const styles = StyleSheet.create({
  attribution: {position:'absolute',bottom:0,right:0,paddingHorizontal:5,paddingVertical:2,backgroundColor:'#ffffffdf'},
  notice: {position:'absolute',top:6,left:6,right:6,backgroundColor:'#131d1be6',borderRadius:4,padding:5},
});
