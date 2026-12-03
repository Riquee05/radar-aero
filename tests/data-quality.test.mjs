import test from 'node:test';
import assert from 'node:assert/strict';
import {distanceKm, nearbyAircraft} from '../public/proximity.js';
import {observedTrend, trailFeatures, seriesSegments} from '../public/spotter.js';

const now = 2000000;
const point = {lat: 0, lon: 0};
const aircraft = {id:'valid',lat:0,lon:0.01,positionAt:now,ground:false};

test('proximity rejects missing, invalid and implausibly future coordinates or timestamps', () => {
    const data = [
        aircraft,
        {...aircraft,id:'future',positionAt:now+10001},
        {...aircraft,id:'zero-time',positionAt:0},
        {...aircraft,id:'old',positionAt:now-120001},
        {...aircraft,id:'invalid-lat',lat:91},
        {...aircraft,id:'missing-ground',ground:undefined},
        {...aircraft,id:'missing-lat',lat:null},
        null,
    ];
    assert.deepEqual(nearbyAircraft(data,point,5,now).map(a=>a.id),['valid']);
});

test('proximity validates the chosen point and radius', () => {
    assert.deepEqual(nearbyAircraft([aircraft],{lat:null,lon:0},5,now),[]);
    assert.deepEqual(nearbyAircraft([aircraft],point,0,now),[]);
    assert.deepEqual(nearbyAircraft([aircraft],point,100,now),[]);
    assert.deepEqual(nearbyAircraft(null,point,5,now),[]);
    assert.ok(Number.isNaN(distanceKm(point,{lat:91,lon:0})));
});

test('distance crossing the antimeridian remains finite and short', () => {
    assert.ok(distanceKm({lat:0,lon:179},{lat:0,lon:-179}) < 230);
    assert.ok(Number.isFinite(distanceKm({lat:0,lon:0},{lat:0,lon:180})));
});

const a={time:10000,coord:[-46,-23],altitudeFt:1000};
const b={time:25000,coord:[-46.1,-23],altitudeFt:1500};
test('trajectory skips invalid coordinates and missing timestamps', () => {
    assert.equal(trailFeatures([a,{...b,coord:[181,-23]}]).features.length,0);
    assert.equal(trailFeatures([a,{...b,time:NaN}]).features.length,0);
    assert.equal(trailFeatures([a,b]).features.length,1);
});

test('trend does not report a number or stable flight for invalid timestamps', () => {
    assert.deepEqual(observedTrend([a,{...b,time:NaN}]),{key:'unknown',label:'Variação não disponível',rate:null});
});

test('charts break segments for out-of-order and missing timestamps', () => {
    assert.deepEqual(seriesSegments([a,b,{...a,time:20000}, {...b,time:40000}], 'altitudeFt').map(s=>s.length),[2,2]);
    assert.deepEqual(seriesSegments([a,{...b,time:null},{...b,time:40000}], 'altitudeFt').map(s=>s.length),[1,1]);
});
