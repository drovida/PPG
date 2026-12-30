# PPG: ibyemezo bitatu na gahunda yo gufunga BL-01 kugeza BL-06

| | |
|---|---|
| **Itariki** | 25 Ukuboza 2026 |
| **Uwayanditse** | Claude. Nta wundi muntu wigenga wayigenzuye |
| **Isimbura** | Request 1 yo muri raporo yo kuri iyi tariki. Request 1 ntigikoreshwa |
| **Imiterere** | Umushinga w'ibyemezo. **Nta cyemejwe, kandi nta cyahinduwe kuri development installation** |
| **B6** | BLOCKED |

## Mu magambo make

1. **Igisubizo cya tekiniki kirahari.** Watcher yatsinze ibizamini 83 kuri 83 kuri throwaway installation. PPG ntirayikoresha, kandi ntirashyirwa kuri development.
2. **BL-01, BL-02, BL-03, BL-05 na BL-06 zishobora gufungwa n'iyi gahunda.** Zikeneye ibyemezo byawe n'ibizamini byo kuri development.
3. **BL-04 ntishobora gufungwa n'iyi watcher yonyine.** Ntibona connection yanzwe cyangwa imara akanya gato cyane. Ikeneye icyemezo cya kane, gitandukanye n'ibi bitatu.
4. **Nabonye ibyuho bibiri bishya uyu munsi**, ntari naravuze muri raporo:
   - **Uburenganzira bwa Windows.** Group `CodexSandboxUsers` ishobora gusoma folder ya database, iya log n'iya test records, atari evidence folder gusa. PostgreSQL ntibigenzura, na watcher ntibibona.
   - **Files za PostgreSQL ubwayo.** Watcher igenzura settings, ariko ntigenzura niba porogaramu iri muri `pgsql\bin` na `pgsql\lib` yasimbujwe.

**Uko ibimenyetso byanditswe**

| Ijambo | Icyo risobanura |
|---|---|
| **BYAGERAGEJWE** | Ikizamini cyakozwe uyu munsi kuri throwaway installation. Ibisubizo biri muri `WATCHER_RUN_5.txt` |
| **BYASOMWE** | Nabisomye uyu munsi muri files cyangwa muri code, server itatangijwe |
| **UMWANZURO WANJYE** | Ni uko mbyumva; nta kizamini kibyemeza |

---

# Icyemezo cya 1: ibyo D-056 igenzura (scope)

### Amagambo y'icyemezo

> Muri development, D-056 ireba server ya PostgreSQL yose: databases zose, accounts, ownership, memberships, uburenganzira, settings zose, connection rules na connections. Database itari ku rutonde ntiyirengagizwa.
>
> Ikinyuranyo cyose n'imiterere nemeje kigomba guhagarika PPG, kugeza nemeje imiterere nshya. PPG igomba guhagarara no mu gihe igenzura ridatanga igisubizo gishya. Impinduka yagaruweho ibarwa nk'ikinyuranyo aho hasigaye ikimenyetso.
>
> Connection ya superuser ivuye kuri iyi PC irandikwa, ariko ntihagarika PPG.
>
> Ibyo igenzura ridashobora kubona biguma ari OPEN. R1, R2, R3 na R4 ntizemewe nk'ibyago, kandi iki cyemezo ntigitangiza B6.

### Ibyo bishobora kumenyekana n'ibidashoboka

"Watcher imenya" bivuga ko byagaragaye kuri throwaway. **PPG ubwayo nta na kimwe iramenya**, kuko kuyihuza na watcher ari umurimo wa B6.

**1. Databases zose**
- **Imenya:** database itari yitezwe, iyiyoberanyije mu izina rya test, copy ya `ppg`, iyahinduriwe izina, iyasimbujwe, iyasibwe, n'iyakozwe igasibwa hagati y'igenzura rimwe n'irindi. BYAGERAGEJWE: `BL02`, 10 kuri 10.
- **Ntimenya:** ibiri imbere muri test databases zanditswe, muri `template0` no muri `ppg_test_template`. Ntimenya na database yakozwe igasibwa watcher yazimye.
- **Uko icyuho kigabanywa:** PPG ihagarara iyo watcher icecetse. Buri test database ubwayo iragenzurwa: izina, nomero, nyirayo, uburenganzira n'ikimenyetso cyayo.
- **Icyemezo cyawe:** iyi scope.

**2. Accounts, ownership, memberships n'uburenganzira**
- **Imenya:** uburyo 16 bwo gutanga uburenganzira butemewe, kuri `ppg`, `postgres`, `template1` na test databases (BYAGERAGEJWE: `BL03`, 16 kuri 16). Imenya na password yahinduwe.
- **Ntimenya:** uburenganzira bwa Windows kuri folders. Ntimenya na membership cyangwa account yongewe ikavanwaho hagati y'igenzura rimwe n'irindi (0 kuri 10).
- **Uko icyuho kigabanywa:** kongera folder rights mu bigenzurwa (W2), no gukuraho iyo group (Icyemezo cya 5).
- **Icyemezo cyawe:** Icyemezo cya 5.

**3. Settings**
- **Imenya:** impinduka muri settings zose server yerekana, harimo 24 `ppg_app` itabona, n'izitegereje restart. BYAGERAGEJWE: `BL05`, 7 kuri 7.
- **Ntimenya:** niba agaciro wemeje kari kabi guhera mbere. Ntimenya na setting connection imwe yihinduriye ubwayo by'akanya gato, cyangwa file ya porogaramu yasimbujwe.
- **Uko icyuho kigabanywa:** kwemeza buri gaciro ukwako, no kugenzura files za PostgreSQL (W1).
- **Icyemezo cyawe:** Icyemezo cya 3.

**4. Connection rules**
- **Imenya:** impinduka muri `pg_hba.conf`, no guhindura file server ikoresha. BYAGERAGEJWE. `pg_ident.conf` isomwa kimwe, ariko impinduka imbere muri yo ntiyageragejwe ukwayo.
- **Ntimenya:** impinduka za firewall cyangwa network ya Windows.
- **Uko icyuho kigabanywa:** server yemera connections zo kuri iyi PC gusa, kandi iyo setting iri mu zigenzurwa.
- **Icyemezo cyawe:** rules ebyiri nshya za `ppg_watch` (Icyemezo cya 2).

**5. Connections**
- **Imenya:** connection itemewe ifunguye igihe watcher irebye, harimo iya replication. BYAGERAGEJWE: `BL04`, 4 kuri 4.
- **Ntimenya:** connection yanzwe, n'ifunguka igafungwa hagati y'igenzura rimwe n'irindi. BYAGERAGEJWE: zombi ntizabonetse.
- **Uko icyuho kigabanywa:** kureba connections kenshi (W3) byagabanya icyuho ariko ntibyakivanaho (UMWANZURO WANJYE). Connection yanzwe iboneka muri server log gusa.
- **Icyemezo cyawe:** Icyemezo cya 4.

**6. Impinduka zakozwe zikagarurwaho**
- **Imenya:** ubwoko 6 kuri 9, inshuro 10 kuri 10 kuri buri bwoko: kwirengagiza row security, setting ya account, iyo setting ihishe muri code, uburenganzira kuri `ppg`, trigger ya change log, na setting ya server.
- **Ntimenya:** ubwoko 3, inshuro 0 kuri 10: membership, account nshya, na setting ya accounts zose. Iyo bivanyweho nta kimenyetso gisigara muri table.
- **Uko icyuho kigabanywa:** kureba kenshi (W3). Kukivanaho byasaba counters cyangwa gusoma log, uburyo bwegereye mitigations 2 na 3, **zitaremejwe**.
- **Icyemezo cyawe:** Icyemezo cya 4.

**7. Superuser**
- **Imenya:** connection ye ifunguye igihe watcher irebye, impinduka ze zisiga ikimenyetso, n'uburyo 4 bwageragejwe bwo kubangamira watcher (`BL14`, 4 kuri 4).
- **Ntimenya:** amakuru yasomye. Superuser uzi uko watcher ikora ashobora kubona ubundi buryo bwo kuyihisha.
- **Uko icyuho kigabanywa:** kwandika buri connection ye yabonetse, no kuyigereranya n'akazi kari kemewe. Kubikemura burundu bisaba undi muntu n'ahandi hantu.
- **Icyemezo cyawe:** niba connection ye yandikwa gusa cyangwa ihagarika PPG. R2 na R3 ziguma OPEN.

**8. Windows administrator**
- **Imenya:** files zigenzurwa zahinduwe, log yari yarabonywe yahinduwe cyangwa yagabanyijwe, na record ya watcher yahinduwe (`BL16` na `BL17`, 7 kuri 7). Igenzura ry'isaha ryubatswe, ariko **ntiryageragejwe**.
- **Ntimenya:** umuntu uhinduye watcher, imiterere yemejwe na record icyarimwe. Ntimenya na log yahinduwe mbere y'uko iyibona. **Nta porogaramu iri kuri iyi PC yabikemura.**
- **Uko icyuho kigabanywa:** wandike SHA-256 ya nyuma ya record hanze y'iyi PC. Bifasha kubona ko record yahinduwe, ariko si ubugenzuzi bwigenga.
- **Icyemezo cyawe:** nta cyo ngusaba ubu. R4 na DP-2 biguma uko biri.

### Amahitamo n'icyifuzo cyanjye

| | Icyo bivuze | Ingaruka |
|---|---|---|
| **A** | Amagambo ari hejuru uko ari | Akazi kemewe ka superuser ntigahagarika PPG, ariko karandikwa |
| **B** | Kimwe na A, ariko connection ya superuser na yo ihagarika PPG | Birakaze kurushaho. Gukora test database na migration byahagarika PPG buri gihe, bikagusaba kwemeza imiterere nshya |

**Ndasaba A muri development.** Kuri pilot byongera gusuzumwa. Sinongeyeho amahitamo yo kugenzura `ppg` gusa, kuko wavuze ko databases zindi zitagomba kwirengagizwa.

---

# Icyemezo cya 2: gushyira watcher kuri development installation

### Amagambo y'icyemezo

> Ibisabwa byo mu gice cya 2.6 nibimara kuzuzwa, nemeye ko kuri development installation hashyirwaho account `ppg_watch` ifite uburenganzira bwo mu gice cya 2.1 gusa, hakorwa impinduka zo mu gice cya 2.2, kandi hakorwa ibizamini K1 kugeza K7. Watcher ireba buri masegonda 5; igisubizo kirengeje amasegonda 30 ntikibarwa nk'igishya.
>
> Imiterere ya mbere n'iya nyuma (baselines) nzazemeza ukwazo. Iki cyemezo ntigitangiza B6 kandi ntigiha `ppg_app` uburenganzira bushya.

### 2.1 Uburenganzira nyabwo bwa `ppg_watch`

| Uburenganzira | Impamvu bukenewe | Icyo budatanga |
|---|---|---|
| Kwinjira uvuye kuri iyi PC, muri `ppg`, `postgres` na `template1` gusa; connections 6 ntarengwa | Watcher isoma imiterere ya buri database muri izo eshatu | Kwinjira muri test databases |
| `CONNECT` kuri `ppg` | Kwinjira kuri `ppg` byavanywe kuri accounts zose; buri imwe irabihabwa ukwayo | Gusoma table n'imwe ya PPG |
| `pg_read_all_settings`, idashobora guhinduka iyo role | Ni bwo buryo buto nabonye bwo gusoma settings 24 | Amakuru cyangwa guhindura setting |
| Gusoma `rolname` na `xmin` muri `pg_authid` | Kumenya ko account cyangwa password yongeye kwandikwa | Password hash |
| Gukoresha function imwe, `ppg_watch.sessions()` | Kumenya uwinjiye, aho avuye n'igihe yatangiriye | Amagambo ya queries z'abandi |

**BYAGERAGEJWE:** `ppg_watch` yangiwe gusoma tables, sessions, users na audit trail, kwandika, gusoma password hashes, gukora accounts, guhindura settings, kuba indi account, gusoma files no guhagarika connection. `ppg_app` nta burenganzira bushya yabonye.

**Icyo ugomba kumenya:** iyo function ikoresha ububasha bwa `postgres`, kuko account isanzwe itabona connections z'abandi neza. Nta kintu yakira kivuye hanze, kandi isubiza inkingi 6 gusa.

### 2.2 Ibizahinduka

| Aho | Impinduka |
|---|---|
| PostgreSQL | Account `ppg_watch`, uburenganzira bwo muri 2.1, schema `ppg_watch` na function imwe muri database `postgres` |
| `pg_hba.conf` | Rules ebyiri nshya; zose ziva kuri 14 zikaba 16 |
| `app/db/install/watch_role.sql` | Kwemera development installation, ubu iyanga |
| `app/scripts/pg-watch.ts` | Kimwe, hamwe na port na folder bya development |
| `app/db/install/checks.sql` | Kongera `ppg_watch` ku rutonde rwa accounts, na rules ebyiri ku rutonde rwa rules |
| `app/scripts/pg-dev.ts` | Rules ebyiri nshya, n'umubare 16 aho kuba 14 |
| `PPG_Dev\secrets\watch.pw` | Password nshya, itigera yerekanwa |
| `PPG_Dev\watch` | Folder nshya ya baseline, record na status |
| ADR-001 | Addendum kuri §3.1, §3.2a, §3.2c na §8.4. **Nzabanza kukwereka amagambo yayo** |

Rules ebyiri nshya, zijya mbere y'igice cya 3 cya `pg_hba.conf`:

```
host     ppg,postgres,template1      ppg_watch                          127.0.0.1/32   scram-sha-256
host     ppg,postgres,template1      ppg_watch                          ::1/128        scram-sha-256
```

**Ibitazahinduka:** `app/src`, migrations, uburyo bwa databases 109, `DECISION_LOG.md`, na settings za server.

### 2.3 Ingaruka zishoboka n'uko twasubira inyuma

| Ingaruka | Uko yirindwa |
|---|---|
| Rule yanditse nabi ishobora gufungira accounts hanze | Copy ya `pg_hba.conf` ibanza kubikwa; rules zisuzumwa mbere yo gukomeza |
| Hiyongeraho account na password bindi kuri iyi PC | Ijya muri `secrets`, ifunguriwe account yawe ya Windows gusa (BYASOMWE) |
| Copy ya `ppg` yanga gukorwa watcher ifunguye | Mu ma scripts ya PPG nabonye ibyo bikoreshwa mu bizamini gusa |
| Buri mpinduka yemewe izasaba baseline nshya | Ni ko byateguwe; igutwara umwanya |
| Niba hari ikibi gisanzweho igihe wemeza baseline ya mbere, watcher igifata nk'icyemewe | `verify` igomba gutsinda mbere, kandi nkwereka urutonde rwa accounts, memberships n'uburenganzira |

**Gusubira inyuma:** ndahagarika watcher, ngakuraho rules ebyiri, ngakoresha aya mabwiriza kuri database `postgres`, hanyuma settings zikongera gusomwa:

```sql
DROP FUNCTION ppg_watch.sessions();
DROP SCHEMA ppg_watch;
REVOKE SELECT (rolname, xmin) ON pg_catalog.pg_authid FROM ppg_watch;
REVOKE CONNECT ON DATABASE ppg FROM ppg_watch;
DROP ROLE ppg_watch;
```

**BYAGERAGEJWE** kuri throwaway (`ROLLBACK.complete`): nyuma yabyo, ibizamini byose bya mbere byongeye gutsinda. Uburyo bwa kabiri ni copy ya folder `data` (74 MB) ikozwe server ihagaze.

### 2.4 Ibimenyetso byo kuri throwaway installation

| Icyageragejwe | PASS | Ibitarabonetse |
|---|---|---|
| Settings 24 | 7 | |
| Uburenganzira bwa `ppg_watch` na `ppg_app` | 3 | |
| Nta mpuruza y'ibinyoma mu kazi gasanzwe | 4 | |
| Databases zitari zitezwe | 10 | |
| Uburenganzira butemewe | 16 | |
| Impinduka z'imiterere | 4 | |
| Connections | 4 | 2 |
| Test databases n'impinduka nyayo icyarimwe | 10 | |
| Impinduka zagaruweho | 6 | 3 |
| Kubangamira watcher | 4 | |
| Files, log na record | 7 | 1 |
| Igisubizo gishaje cyangwa kibura | 2 | |
| Guhagarara, restart na crash | 5 | |
| Gusubira inyuma | 1 | |
| **Byose hamwe** | **83, nta FAIL** | **6** |

**Ibyatsinzwe mbere:** runs eshatu za mbere zagize FAIL. Mu ya gatatu, 4 zari impuruza z'ibinyoma zatewe n'amakosa ya watcher yanjye. Nakosoye watcher, sinahindura ibyari byitezwe.

### 2.5 Uko bizakorwa umaze kubyemeza

| | Intambwe | Duhagarara iyo |
|---|---|---|
| 1 | Server ihagaze: copy ya `data` na `pg_hba.conf`, na SHA-256 zazo | Copy itangana n'umwimerere |
| 2 | Gutangiza server no gukoresha `verify` ya none | Hari ikizamini gitsinzwe |
| 3 | Gukoresha `watch_role.sql` ifite SHA-256 wemeje | Hari error; byose bisubira inyuma icyarimwe |
| 4 | Gushyiraho password, na rules ebyiri, no kuzisoma | Hari rule ifite error |
| 5 | `verify` nshya, K1 na K2 | Hari igitandukanye |
| 6 | Baseline ya mbere; wowe wemeza SHA-256 yayo. Watcher ntikora itayifite | Hari umurongo tudasobanukiwe |
| 7 | K3 kugeza K7 | Hari icyo watcher itabonye, cyangwa impuruza y'ikinyoma |
| 8 | Baseline ya nyuma; wowe wemeza SHA-256 yayo. Impuruza za K5 na K6 ntizivaho itaremezwa | Hari umurongo tudasobanukiwe |

**Ibizamini byo kuri development**

| | Ikizamini | Igisabwa |
|---|---|---|
| **K1** | Gusoma settings 24 | `ppg_watch` 24 kuri 24; `ppg_app` yangirwa 24 |
| **K2** | Kugereranya buri setting n'agaciro kari mu Cyemezo cya 3 | 24 kuri 24 |
| **K3** | Kureba inshuro 10 nta cyahindutse, na VACUUM | Nta mpuruza |
| **K4** | Gukora test database inshuro 2 no kuyisiba, nk'uko test 7c yabigenje | Nta mpuruza |
| **K5** | Gukora no gusiba `ppg_extra`, database irimo ubusa itanditswe | Iraboneka, impuruza ntivaho yonyine |
| **K6** | Guha `ppg_app` uburenganzira burenze kuri test database izahita isibwa | Buraboneka |
| **K7** | Guhagarika watcher | Nyuma y'amasegonda 30 nta burenganzira bwo gukomeza butangwa |

Nta mpinduka n'imwe yo kugerageza ikorwa kuri database `ppg`. Ibizamini byangiza, nka crash, biguma kuri throwaway.

### 2.6 Ibigomba kubanza kuzuzwa

1. Icyemezo cya 1 cyemejwe.
2. W1 kugeza W6 (igice cya 4) zatsinze kuri code ya nyuma.
3. Icyemezo cya 5 ku burenganzira bwa folders cyafashwe.
4. Settings zo mu itsinda A na C zasubijwe.
5. Addendum ya ADR-001 wayisomye urayemeza.
6. Weretswe `watch_role.sql` ya nyuma na SHA-256 yayo.

### Amahitamo n'icyifuzo cyanjye

| | Icyo bivuze | Ingaruka |
|---|---|---|
| **A** | Kuyishyiraho ibisabwa byose bimaze kuzuzwa | Ni bwo buryo bumwe bwo kwemeza BL-02, BL-03, BL-05 na BL-06 kuri development |
| **B** | Kuyigumisha kuri throwaway | Nta ngaruka nshya, ariko izo blockers ntizifungwa |
| **C** | Guha `ppg_app` ubwo burenganzira | Yongerera PPG ububasha, kandi wabyanze |

**Ndasaba A, ariko atari uyu munsi.** Ibisabwa byo muri 2.6 ntibiruzura.

**Wemeze ibi ubizi:** watcher ireba niba umurongo wongeye kwandikwa. Ntikoresha counters cyangwa igihe cya reload bya mitigation 2, ariko intego yabyo irasa. Isoma na server log, ariko igenzura gusa ko igice yabonye kitahindutse; ntishakamo amabwiriza nka mitigation 3.

---

# Icyemezo cya 3: settings 24

**Nta setting n'imwe nsaba guhindura.** Kwemeza agaciro bivuga ko watcher izatanga impuruza iyo kahindutse. **Subiza buri setting ukwayo**, ukoresheje nomero yayo.

**Aho "agaciro k'ubu" kavuye:** nasomye `postgresql.conf` na `postgresql.auto.conf` bya development, server itatangijwe. Muri 24, `unix_socket_directories` yonyine ni yo yanditswemo. Izindi zikoresha default ya PostgreSQL 18.7, nasomye kuri throwaway ikoresha porogaramu imwe. Agaciro nyako kazemezwa na K1 na K2.

## Itsinda A: ibimenyetso birahagije (7)

Utu gaciro twakoreshejwe mu bizamini byatsinze kuri throwaway, kandi watcher yabonye impinduka kuri buri kamwe.

| | Setting | Ubu | Nsaba | Impamvu | Karamutse gahindutse | Uko twagenzura PPG |
|---|---|---|---|---|---|---|
| **S-01** | `shared_preload_libraries` | Ubusa | Ubusa | PPG nta code y'inyongera ikeneye muri server | Code nshya ikorera muri server yose. Bisaba restart; izina ritabaho ribuza server gutangira | Server iratangira; `verify` iratsinda |
| **S-02** | `session_preload_libraries` | Ubusa | Ubusa | Kimwe, kuri buri connection | Code nshya kuri connections nshya; izina ritabaho rizibuza gufunguka | `ppg_app` irinjira; `verify` iratsinda |
| **S-03** | `oauth_validator_libraries` | Ubusa | Ubusa | Rules zose zikoresha password cyangwa zikanga; nta ya OAuth | Nta ngaruka hatari rule ya OAuth; ihari, iyo code yahitamo uwinjira | Password itari yo yangwa |
| **S-04** | `external_pid_file` | Ubusa | Ubusa | PPG ntikoresha iyo file | Server yandika indi file. Bisaba restart | Server iratangira, nta file nshya |
| **S-05** | `unix_socket_directories` | Ubusa, yanditswemo | Ubusa | PPG yinjirira kuri 127.0.0.1 gusa | Hafunguka indi nzira; rules ziyanga zose. Bisaba restart | Kwinjira unyuze muri iyo nzira birangwa |
| **S-06** | `primary_conninfo` | Ubusa | Ubusa | Iyi server si copy y'indi | Nta ngaruka idahinduwe copy; ishobora kubamo password | Server yemeza ko itari copy |
| **S-07** | `krb_server_keyfile` | Ubusa | Ubusa | Nta rule ya Kerberos ihari | Nta ngaruka hatari iyo rule | Rules ntizahindutse; password irakora |

**Icyifuzo:** YEGO kuri buri imwe.

## Itsinda B: zikeneye ikindi kizamini mbere yo kwemezwa (7)

| | Setting | Ubu | Nsaba | Impamvu | Karamutse gahindutse | Uko twagenzura PPG | Ikibura |
|---|---|---|---|---|---|---|---|
| **S-08** | `dynamic_library_path` | `$libdir` | `$libdir` | Code iva muri folder ya PostgreSQL gusa | Code yava ahandi hantu | `verify`; extension ikenewe irakora | W1: iyo folder ntigenzurwa |
| **S-09** | `extension_control_path` | `$system` | `$system` | Kimwe, kuri extensions | Extension yava ahandi | Nta extension nshya ihari | W1 |
| **S-10** | `jit_provider` | `llvmjit` | `llvmjit` | Ni default. File yayo ntiri muri installation, bityo nta cyo ikora | Hashoboraga kwinjira indi DLL. Bisaba restart | Server iratangira; `verify` iratsinda | W1 |
| **S-11** | `config_file` | `…/PPG_Dev/data/postgresql.conf` | Kimwe | Server isoma file igenzurwa | Server yakoresha izindi settings zose. Bisaba restart | Settings zose zigereranywa na baseline | K1, K2 |
| **S-12** | `hba_file` | `…/PPG_Dev/data/pg_hba.conf` | Kimwe | Rules zikora ni zo zigenzurwa | Hakora izindi rules. Bisaba restart | Rules 16 zirasomwa, zigereranywa | K1, K2 |
| **S-13** | `ident_file` | `…/PPG_Dev/data/pg_ident.conf` | Kimwe | Iyo file nta rule irimo ubu | Yafasha guhuza izina rya Windows na account, habaye rule ibikoresha. Bisaba restart | Nta rule irimo | K1, K2 |
| **S-14** | `data_directory` | `…/PPG_Dev/data` | Kimwe | Ni ho amakuru ya development ari | Server yakoresha andi makuru. Bisaba restart | Database `ppg` na migrations zayo zirasomwa | K1, K2 |

**Icyifuzo:** ntuzemeze uyu munsi. S-08 kugeza S-10 zitegereze W1. S-11 kugeza S-14 zitegereze gusomwa kuri development.

## Itsinda C: nta ngaruka zifite ubu; zahagije kuri development gusa (10)

Izi settings zitegeka ibintu bizimije muri development: encryption (`ssl` = off), log collector (off), n'isohoka rya logical changes (`wal_level` = replica). **Kwemeza agaciro kazo hano ntibivuga ko gakwiye pilot.**

| | Setting | Ubu | Nsaba (development) | Impamvu | Karamutse gahindutse | Uko twagenzura PPG | Ikizakenerwa mbere ya pilot |
|---|---|---|---|---|---|---|---|
| **S-15** | `output_plugin_libraries` | `pgoutput, test_decoding` | Kimwe | Ni default; ntikora kuri `replica` | Yakwemera indi code yo gusohora impinduka | `wal_level` iracyari `replica`, bityo gusohora impinduka birangwa | Kugerageza kuyigabanya |
| **S-16** | `log_directory` | `log` | Kimwe | Collector irazimye; log ijya muri `PPG_Dev\log` | Nta cyo ubu | Log ikomeza kwandikwa aho iri | Aho log ibikwa |
| **S-17** | `log_filename` | `postgresql-%Y-%m-%d_%H%M%S.log` | Kimwe | Kimwe | Nta cyo ubu | Kimwe | Igihe log imara |
| **S-18** | `ssl_ciphers` | `HIGH:MEDIUM:+3DES:!aNULL` | Kimwe | Encryption irazimye | Nta cyo ubu | `ppg_app` irinjira | **Kwemera uburyo bwa kera (MEDIUM, 3DES) bigomba kongera gusuzumwa** |
| **S-19** | `ssl_tls13_ciphers` | Ubusa | Ubusa | Kimwe | Nta cyo ubu | Kimwe | Ikizamini cya TLS 1.3 |
| **S-20** | `ssl_groups` | `X25519:prime256v1` | Kimwe | Kimwe | Nta cyo ubu | Kimwe | Ikizamini cya TLS |
| **S-21** | `ssl_dh_params_file` | Ubusa | Ubusa | Nta file ikenewe | Nta cyo ubu | Kimwe | Ikizamini cya TLS |
| **S-22** | `ssl_min_protocol_version` | `TLSv1.2` | Kimwe | Kimwe | Nta cyo ubu | Kimwe | TLS 1.1 igomba kwangwa |
| **S-23** | `ssl_max_protocol_version` | Ubusa | Ubusa | Nta mupaka ukenewe | Nta cyo ubu | Kimwe | TLS 1.3 igomba gukora |
| **S-24** | `ssl_passphrase_command` | Ubusa | Ubusa | Nta certificate ikoreshwa | Command yakoreshwa na server encryption ifunguwe | Kimwe | Uko urufunguzo rubikwa |

**Icyifuzo:** YEGO kuri buri imwe, muri development gusa.

## Nihagira setting uhitamo guhindura

1. Kuyihindura kuri throwaway, tukongera gukora ibizamini bya database, ibya watcher na quality gate.
2. Kukwereka ibisubizo; wowe ukemeza impinduka kuri development.
3. Kubika copy ya settings files, guhindura, hanyuma reload cyangwa restart.
4. Gusoma agaciro gashya muri server no gukoresha `verify`.
5. Kwemeza baseline nshya. Gusubira inyuma ni ugusubizaho copy ya files, ugakora reload cyangwa restart.

---

# 4. Gahunda yo gufunga BL-01 kugeza BL-06

### 4.1 Uko zifatanye

- **BL-01 ibanza.** Iyo scope itaremezwa, nta kizamini cyagaragaza ko izindi zarangiye.
- **BL-02 na BL-06 zikemurwa hamwe.** Kubona database itemewe no kudatanga impuruza ku yemewe ni ikizamini kimwe.
- **BL-05 ibanziriza baseline.** Baseline irimo agaciro ka settings wemeje.
- **BL-03 ikeneye uburenganzira bwa folders**, kuko usoma folder ya database adakeneye PostgreSQL.
- **BL-04 ni yo yonyine isaba ubundi buryo** burenze iyi watcher.

### 4.2 Intambwe

| | Icyo dukora | Aho gikorerwa | Bisaba icyemezo cyawe? | Kirangira iyo |
|---|---|---|---|---|
| **1** | Icyemezo cya 1 | Inyandiko | **Yego** | Usubije |
| **2** | W1: kugenzura files za PostgreSQL (`bin`, `lib`, extensions) | Throwaway | Oya | DLL yasimbujwe iraboneka |
| | W2: kugenzura uburenganzira bwa folders | Throwaway | Oya | Uburenganzira bwongeweho buraboneka |
| | W3: kureba connections na accounts kenshi | Throwaway | Oya | Hapimwe igihe gito connection cyangwa account igomba kumara ngo iboneke |
| | W4: kugerageza igenzura ry'isaha, isaha ya PC idahinduwe | Ikizamini cya code | Oya | Isaha yasimbutse iraboneka |
| | W5: gukora installation yose na rollback nk'uko bizakorwa kuri development | Throwaway | Oya | `verify` nshya iratsinda; nyuma ya rollback, iya kera iratsinda |
| | W6: ibizamini byose kuri code ya nyuma, na scenario ya 7c | Throwaway | Oya | Nta FAIL |
| **3** | Icyemezo cya 5, na settings zo mu itsinda A na C | Windows; inyandiko | **Yego** | Usubije; folder rights zongeye gusomwa |
| **4** | Icyemezo cya 2 na addendum ya ADR-001 | Inyandiko | **Yego** | Usubije |
| **5** | Gushyiraho watcher, K1 na K2 | Development | Byemejwe mu ntambwe ya 4 | Byose biratsinda |
| **6** | Settings zo mu itsinda B, na baseline ya mbere | Development | **Yego** | Wemeje buri setting na SHA-256 |
| **7** | K3 kugeza K7, hanyuma baseline ya nyuma | Development | **Yego**, kuri baseline | Byose biratsinda; wemeje SHA-256 |
| **8** | Icyemezo cya 4, hanyuma ikizamini cya BL-04 | Throwaway | **Yego** | Reba BL-04 hepfo |
| **9** | Gufunga buri blocker | Inyandiko | **Yego** | Uvuze ko ifunzwe |

W1 kugeza W6 nta na kimwe ndatangira, kuko wasabye iyi nyandiko gusa. Intambwe ya 2, iya 3 n'iya 8 ntizitegerezanya.

### 4.3 Igisabwa kugira ngo buri blocker ifungwe

| | Ibizamini | Ifungwa iyo | Ibimenyetso bibikwa |
|---|---|---|---|
| **BL-01** | Buri kintu kivugwa muri scope kigomba kugira ikizamini, cyangwa kikandikwa nk'ikidashoboka | Icyemezo cya 1 cyanditswe, kandi nta kintu cya scope kidafite ikizamini cyangwa umupaka wanditse | Amagambo yawe; imbonerahamwe ya scope n'ibizamini |
| **BL-02** | `BL02` 10 kuri 10 na 1 itemewe muri 109, kuri throwaway; K5 kuri development | Byose byatsinze kuri code ya nyuma | Output, SHA-256 ya code, record ya watcher |
| **BL-03** | `BL03` 16 kuri 16 na W2 kuri throwaway; K6 kuri development | Byatsinze, kandi Icyemezo cya 5 cyashyizwe mu bikorwa | Kimwe; folder rights mbere na nyuma |
| **BL-04** | Connection yanzwe, connection ngufi, connection ndende na replication: 10 kuri 10 buri imwe; nta mpuruza ku databases 109 | Ibyo byose byatsinze n'uburyo wemeje, kandi hari umuntu usuzuma n'igihe records zimara | Output; imirongo ya log yavanywemo amakuru y'ibanga; izina ry'usuzuma |
| **BL-05** | `BL05` 7 kuri 7 na W1 kuri throwaway; K1 na K2 kuri development | Settings 24 zose zifite agaciro wemeje kandi gasomwe kuri development | Imbonerahamwe ya 24: agaciro wemeje n'akasomwe |
| **BL-06** | `BL06` 10 kuri 10, databases 109, W6; K4 kuri development | Byatsinze hamwe n'ibya BL-02, kandi wemeje niba K4 isubiza ikibazo cya 7c | Output; umwanzuro wawe kuri 7c |

**Icyo gufunga bidasobanura:** bivuga ko kubona ikosa byageragejwe. Guhagarika PPG ubwayo bikomeza kuba umurimo wa B6 (BL-19). R1 kugeza R4 ziguma OPEN.

### 4.4 Uko blocker ifungwa burundu

1. Ibizamini byo muri 4.3 byatsinze, ibimenyetso bibitse na SHA-256 zabyo, kandi uvuze uti "BL-0x ifunzwe".
2. Ibizamini byayo biguma muri project. Byongera gukorwa igihe code bigenzura ihindutse.
3. **Ifungurwa gusa** iyo ikizamini cyayo gitsinzwe, habonetse ikimenyetso ko uburinzi bwayo butagikora, cyangwa uhinduye scope.
4. Ikibazo gishya gihabwa nomero yacyo umaze kubyemeza. Ntigisubiza inyuma iyarangiye.

### 4.5 Ibitazahinduka

- **Databases 109** ziguma uko ziteye. Watcher ntizihindura kandi nta n'imwe yirengagiza.
- **Test 7c iguma FAIL.** Icyo gisubizo ni icya mitigations 2 na 3. K4 ikora ibintu bimwe ku buryo bundi, kandi izandikwa ukwayo.
- **DP-10 iguma PROPOSED, NOT APPROVED.** Iyi watcher ntiyikeneye.
- **Nta kizamini kizoroshywa** kugira ngo gitsinde.

---

# 5. Ibyo nkeneye ko wemeza

Buri cyemezo gihagarara ukwacyo. "Yego" kuri kimwe ntibarwa ku kindi.

| Igihe | Icyemezo | Ibisubizo bishoboka | Icyifuzo |
|---|---|---|---|
| **Ubu** | **1.** Scope ya D-056 | A / B / Oya | **A** |
| **Ubu** | **3.** S-01 kugeza S-07 | Yego cyangwa Oya kuri buri imwe | **Yego** |
| **Ubu** | **3.** S-15 kugeza S-24, development gusa | Yego cyangwa Oya kuri buri imwe | **Yego** |
| **Ubu** | **5.** Uburenganzira bwa folders | Yego / Oya | **Yego** |
| W1 kugeza W6 zirangiye | **2.** Watcher kuri development | A / B | **A** |
| W1, K1 na K2 zirangiye | **3.** S-08 kugeza S-14, na baseline ya mbere | Yego cyangwa Oya kuri buri imwe | Nzabikubwira mfite ibisubizo |
| K3 kugeza K7 zirangiye | Baseline ya nyuma | Yego / Oya | Nzabikubwira mfite ibisubizo |
| Igihe ushakiye | **4.** Ikizamini cya BL-04 | A / B / C | **A** |

### Icyemezo cya 4: ikizamini cyo kuziba icyuho cya BL-04

> Nemeye ko kuri throwaway gusa hageragezwa: (a) gusoma muri server log imirongo ya connections gusa; (b) counters za accounts na memberships gusa. Kwemera ikizamini si kwemera kubikoresha.

- **Impamvu:** connection yanzwe iboneka muri log gusa.
- **Witonde:** (a) yegereye mitigation 3, (b) yegereye mitigation 2. Zombi ntizemejwe. Ni yo mpamvu ntazabigerageza utabivuze.
- **A:** kwemera ikizamini. **B:** umuntu wemeje asoma log ku gihe kizwi; bibona ikibazo bitinze. **C:** ntabyo; BL-04 iguma OPEN kandi ikomeza kubuza B6 gutangira.
- **Icyo bitakemura:** setting ya accounts zose yongewe ikavanwaho. Counter yayo yongera guteza ikibazo cya test 7c, kuko buri test database yandika muri table imwe na yo.

### Icyemezo cya 5: uburenganzira bwa folders

> Kuraho uburenganzira bwo gusoma bwa `CodexSandboxUsers` kuri `PPG_Dev`, `PPG_TierC` na `PPG_Dev_Evidence`.

- **BYASOMWE uyu munsi:** iyo group ifite accounts ebyiri za Windows, kandi ishobora gusoma izo folders zose uko ari eshatu. Folder `secrets` ya development yo ifunguriwe account yawe gusa.
- **Impamvu:** folder ya database ibamo ibiri muri database byose, na password hashes. Amakuru arimo ni synthetic, ariko BL-03 ntiyafungwa iyo nzira igifunguye. Ni na yo mpamvu ibizamini 2 bya evidence byatsinzwe.
- **Icyo sinzi:** uwashyizeho ubwo burenganzira, n'igihe. Sindakeka ko bwakoreshejwe nabi cyangwa ko butakoreshejwe.
- **Ingaruka:** Codex ntizongera gusoma izo folders. Ibyo bihuye n'uko nta burenganzira ifite ubu.

Nubyemeza, ni aya mabwiriza atatu:

```powershell
icacls "$HOME\PPG_Dev" /remove:g "JAH\CodexSandboxUsers"
```

```powershell
icacls "$HOME\PPG_TierC" /remove:g "JAH\CodexSandboxUsers"
```

```powershell
icacls "$HOME\PPG_Dev_Evidence" /remove:g "JAH\CodexSandboxUsers"
```

Gusubira inyuma, kuri buri folder:

```powershell
icacls "$HOME\PPG_Dev" /grant "JAH\CodexSandboxUsers:(OI)(CI)(RX)"
```

**Ikizamini:** kongera gusoma uburenganzira, n'ibizamini 2 bya evidence bigatsinda.

---

# 6. Ibyakozwe n'ibitakozwe uyu munsi kuri iyi nyandiko

- **Nakoze:** gusoma code, ibisubizo by'ibizamini, settings files za development n'uburenganzira bwa folders. Nanditse iyi file imwe.
- **Sinakoze:** gutangiza server, guhindura database, `app/src`, migrations, `DECISION_LOG.md` cyangwa ADR-001. Nta kizamini gishya, Codex, Git Bash, commit cyangwa push. `oi125_step3` ntiyakozweho.
- **Ntibyagenzuwe:** agaciro ka settings kuri server ya development ikora, kuko itatangijwe. Ibizamini byose ni ibyanjye; nta muntu wigenga wabigenzuye.
