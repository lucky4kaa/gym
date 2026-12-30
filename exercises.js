/* Exercise library. One line: group;equipment;dose;picture;per side;English;Russian;Ukrainian;Dutch (empty = English).
   Workouts store the English name, so never rename a line, only add new ones. */
(function () {
  "use strict";
  var DATA = `
ch;b;A;bench;;Barbell Bench Press;Жим штанги лёжа;Жим штанги лежачи;Bankdrukken
ch;b;A;incbar;;Incline Barbell Bench Press;Жим штанги на наклонной;Жим штанги на похилій;Schuin bankdrukken
ch;b;A;bench;;Decline Barbell Bench Press;Жим штанги головой вниз;Жим штанги головою вниз;Bankdrukken op aflopende bank
ch;b;A;bench;;Barbell Floor Press;Жим штанги с пола;Жим штанги з підлоги;Floor press met halterstang
ch;d;A;bench;;Dumbbell Bench Press;Жим гантелей лёжа;Жим гантелей лежачи;Bankdrukken met dumbbells
ch;d;B;incdb;;Incline Dumbbell Press;Жим гантелей на наклонной;Жим гантелей на похилій;Schuin drukken met dumbbells
ch;d;B;bench;;Decline Dumbbell Press;Жим гантелей головой вниз;Жим гантелей головою вниз;Dumbbell press op aflopende bank
ch;d;B;bench;;Dumbbell Floor Press;Жим гантелей с пола;Жим гантелей з підлоги;Floor press met dumbbells
ch;d;B;bench;;Dumbbell Squeeze Press;Жим гантелей вплотную;Жим гантелей разом;
ch;d;C;flyd;;Dumbbell Fly;Разведение гантелей лёжа;Розведення гантелей лежачи;Dumbbell flyes
ch;d;C;flyd;;Incline Dumbbell Fly;Разведение гантелей на наклонной;Розведення гантелей на похилій;Schuine dumbbell flyes
ch;d;C;pullover;;Dumbbell Pullover;Пуловер с гантелью;Пуловер з гантеллю;
ch;m;B;chestm;;Machine Chest Press;Жим от груди в тренажёре;Жим від грудей у тренажері;Chest press machine
ch;m;B;chestm;;Incline Machine Chest Press;Наклонный жим в тренажёре;Похилий жим у тренажері;Schuine chest press machine
ch;m;C;pecdeck;;Pec Deck Fly;Сведение рук в «бабочке»;Зведення рук у «метелику»;Butterfly
ch;c;C;fly;;Cable Crossover;Сведение рук в кроссовере;Зведення рук у кросовері;
ch;c;C;fly;;Low To High Cable Fly;Сведение в кроссовере снизу вверх;Зведення в кросовері знизу вгору;Cable fly van laag naar hoog
ch;c;C;fly;;High To Low Cable Fly;Сведение в кроссовере сверху вниз;Зведення в кросовері згори вниз;Cable fly van hoog naar laag
ch;c;B;chestm;;Cable Chest Press;Жим от груди в кроссовере;Жим від грудей у кросовері;Chest press met kabel
ch;s;A;bench;;Smith Machine Bench Press;Жим лёжа в Смите;Жим лежачи у Сміті;Bankdrukken in Smith machine
ch;s;A;incbar;;Incline Smith Machine Press;Наклонный жим в Смите;Похилий жим у Сміті;Schuin drukken in Smith machine
ch;w;B;pushup;;Push Up;Отжимания;Віджимання;Opdrukken
ch;w;B;pushup;;Incline Push Up;Отжимания от скамьи;Віджимання від лави;Opdrukken met handen op bank
ch;w;B;pushup;;Decline Push Up;Отжимания, ноги на скамье;Віджимання, ноги на лаві;Opdrukken met voeten op bank
ch;w;B;dip;;Chest Dip;Отжимания на брусьях на грудь;Віджимання на брусах на груди;Dips voor borst
ba;b;A;deadlift;;Barbell Deadlift;Становая тяга;Станова тяга;Deadlift
ba;b;A;deadlift;;Rack Pull;Тяга с плинтов;Тяга з плінтів;
ba;b;A;row;;Barbell Bent Over Row;Тяга штанги в наклоне;Тяга штанги в нахилі;Voorovergebogen roeien met halterstang
ba;b;A;row;;Pendlay Row;Тяга Пендлея;Тяга Пендлея;
ba;b;B;row;;Underhand Barbell Row;Тяга штанги обратным хватом;Тяга штанги зворотним хватом;Roeien met halterstang, onderhandse greep
ba;p;B;row;;T Bar Row;Тяга Т-грифа;Тяга Т-грифа;
ba;d;B;dbrow;1;Single Arm Dumbbell Row;Тяга гантели одной рукой;Тяга гантелі однією рукою;Roeien met één dumbbell
ba;d;B;row;;Dumbbell Bent Over Row;Тяга двух гантелей в наклоне;Тяга двох гантелей у нахилі;Voorovergebogen roeien met dumbbells
ba;d;B;dbrow;;Chest Supported Dumbbell Row;Тяга гантелей лёжа на скамье;Тяга гантелей лежачи на лаві;Dumbbell row met borststeun
ba;c;B;pulldown;;Lat Pulldown;Тяга верхнего блока;Тяга верхнього блока;
ba;c;B;pulldown;;Close Grip Lat Pulldown;Тяга верхнего блока узким хватом;Тяга верхнього блока вузьким хватом;Lat pulldown met smalle greep
ba;c;B;pulldown;;Reverse Grip Lat Pulldown;Тяга верхнего блока обратным хватом;Тяга верхнього блока зворотним хватом;Lat pulldown met onderhandse greep
ba;c;B;pulldown;;Neutral Grip Lat Pulldown;Тяга верхнего блока нейтральным хватом;Тяга верхнього блока нейтральним хватом;Lat pulldown met neutrale greep
ba;c;C;pulldown;1;Single Arm Lat Pulldown;Тяга верхнего блока одной рукой;Тяга верхнього блока однією рукою;Lat pulldown met één arm
ba;c;C;pushdown;;Straight Arm Pulldown;Тяга вниз прямыми руками;Тяга вниз прямими руками;Pulldown met gestrekte armen
ba;c;B;cablerow;;Seated Cable Row;Тяга нижнего блока сидя;Тяга нижнього блока сидячи;Zittend roeien met kabel
ba;c;B;cablerow;;Wide Grip Seated Cable Row;Тяга нижнего блока широким хватом;Тяга нижнього блока широким хватом;Zittend roeien met brede greep
ba;c;B;cablerow;1;Single Arm Cable Row;Тяга блока одной рукой;Тяга блока однією рукою;Kabelroeien met één arm
ba;m;B;rowm;;Machine Row;Горизонтальная тяга в тренажёре;Горизонтальна тяга в тренажері;Roeien op machine
ba;m;B;rowm;;Chest Supported Machine Row;Тяга в тренажёре с упором груди;Тяга в тренажері з упором грудей;Machine row met borststeun
ba;m;B;pulldown;;Machine Pulldown;Вертикальная тяга в тренажёре;Вертикальна тяга в тренажері;Pulldown machine
ba;m;C;pullover;;Machine Pullover;Пуловер в тренажёре;Пуловер у тренажері;Pullover machine
ba;m;B;pulldown;;Assisted Pull Up;Подтягивания в гравитроне;Підтягування в гравітроні;Pull-up met ondersteuning
ba;w;B;pulldown;;Pull Up;Подтягивания;Підтягування;Optrekken
ba;w;B;pulldown;;Chin Up;Подтягивания обратным хватом;Підтягування зворотним хватом;
ba;w;B;pulldown;;Neutral Grip Pull Up;Подтягивания нейтральным хватом;Підтягування нейтральним хватом;Optrekken met neutrale greep
ba;w;B;invrow;;Inverted Row;Австралийские подтягивания;Австралійські підтягування;
ba;w;C;backext;;Back Extension;Гиперэкстензия;Гіперекстензія;Rugextensie
ba;m;C;backm;;Machine Back Extension;Разгибание спины в тренажёре;Розгинання спини в тренажері;Rugextensie op machine
ba;w;C;superman;;Superman;Супермен лёжа;Супермен лежачи;
ba;b;B;goodm;;Good Morning;Наклоны со штангой;Нахили зі штангою;
ba;b;C;shrug;;Barbell Shrug;Шраги со штангой;Шраги зі штангою;Shrugs met halterstang
ba;d;C;shrug;;Dumbbell Shrug;Шраги с гантелями;Шраги з гантелями;Shrugs met dumbbells
sh;b;A;ohp;;Barbell Overhead Press;Жим штанги стоя;Жим штанги стоячи;Schouderdrukken met halterstang
sh;b;A;ohp;;Seated Barbell Press;Жим штанги сидя;Жим штанги сидячи;Zittend schouderdrukken met halterstang
sh;b;A;ohp;;Push Press;Швунг жимовой;Швунг жимовий;
sh;d;B;ohp;;Seated Dumbbell Shoulder Press;Жим гантелей сидя;Жим гантелей сидячи;Zittend schouderdrukken met dumbbells
sh;d;B;ohp;;Standing Dumbbell Shoulder Press;Жим гантелей стоя;Жим гантелей стоячи;Staand schouderdrukken met dumbbells
sh;d;B;ohp;;Arnold Press;Жим Арнольда;Жим Арнольда;
sh;p;B;landmine;1;Landmine Press;Жим штанги в упоре одной рукой;Жим штанги в упорі однією рукою;
sh;m;B;ohp;;Machine Shoulder Press;Жим на плечи в тренажёре;Жим на плечі в тренажері;Shoulder press machine
sh;s;B;ohp;;Smith Machine Shoulder Press;Жим сидя в Смите;Жим сидячи у Сміті;Schouderdrukken in Smith machine
sh;d;C;lateral;;Dumbbell Lateral Raise;Махи гантелями в стороны;Махи гантелями в сторони;Zijwaarts heffen met dumbbells
sh;d;C;lateral;;Seated Lateral Raise;Махи в стороны сидя;Махи в сторони сидячи;Zittend zijwaarts heffen
sh;c;C;lateral;1;Cable Lateral Raise;Мах в сторону на блоке;Мах у сторону на блоці;Zijwaarts heffen met kabel
sh;m;C;lateral;;Machine Lateral Raise;Махи в стороны в тренажёре;Махи в сторони в тренажері;Lateral raise machine
sh;d;C;front;;Dumbbell Front Raise;Подъём гантелей перед собой;Підйом гантелей перед собою;Voorwaarts heffen met dumbbells
sh;c;C;front;;Cable Front Raise;Подъём перед собой на блоке;Підйом перед собою на блоці;Voorwaarts heffen met kabel
sh;p;C;front;;Plate Front Raise;Подъём блина перед собой;Підйом диска перед собою;Voorwaarts heffen met schijf
sh;m;C;revpec;;Reverse Pec Deck;Обратная «бабочка»;Зворотний «метелик»;Omgekeerde pec deck
sh;d;C;row;;Bent Over Reverse Fly;Разведение гантелей в наклоне;Розведення гантелей у нахилі;Voorovergebogen reverse fly
sh;c;C;revpec;;Cable Reverse Fly;Обратные разведения на блоке;Зворотні розведення на блоці;Reverse fly met kabel
sh;c;C;cablerow;;Face Pull;Тяга каната к лицу;Тяга каната до обличчя;
sh;b;B;shrug;;Barbell Upright Row;Тяга штанги к подбородку;Тяга штанги до підборіддя;Upright row met halterstang
sh;c;B;shrug;;Cable Upright Row;Тяга блока к подбородку;Тяга блока до підборіддя;Upright row met kabel
sh;c;C;rot;1;Cable External Rotation;Вращение плеча наружу на блоке;Обертання плеча назовні на блоці;Externe rotatie met kabel
sh;d;C;siderot;1;Side Lying External Rotation;Вращение плеча наружу лёжа на боку;Обертання плеча назовні лежачи на боці;Externe rotatie liggend op zij
sh;c;C;rot;1;Cable Internal Rotation;Вращение плеча внутрь на блоке;Обертання плеча всередину на блоці;Interne rotatie met kabel
bi;b;B;dbcurl;;Barbell Curl;Подъём штанги на бицепс;Підйом штанги на біцепс;Biceps curl met halterstang
bi;b;B;dbcurl;;EZ Bar Curl;Подъём EZ-грифа на бицепс;Підйом EZ-грифа на біцепс;Biceps curl met EZ-stang
bi;d;C;dbcurl;;Dumbbell Bicep Curl;Сгибание рук с гантелями;Згинання рук з гантелями;Biceps curl met dumbbells
bi;d;C;dbcurl;1;Alternating Dumbbell Curl;Сгибание рук поочерёдно;Згинання рук по черзі;Afwisselende dumbbell curl
bi;d;C;dbcurl;;Incline Dumbbell Curl;Сгибание рук на наклонной;Згинання рук на похилій;Dumbbell curl op schuine bank
bi;d;C;dbcurl;;Hammer Curl;«Молотки» с гантелями;«Молотки» з гантелями;
bi;d;C;dbcurl;1;Concentration Curl;Концентрированное сгибание;Концентроване згинання;Concentratiecurl
bi;d;C;dbcurl;1;Cross Body Hammer Curl;«Молотки» к другому плечу;«Молотки» до іншого плеча;
bi;b;C;preacher;;Preacher Curl;Сгибание на скамье Скотта;Згинання на лаві Скотта;
bi;d;C;preacher;1;Dumbbell Preacher Curl;Сгибание с гантелью на скамье Скотта;Згинання з гантеллю на лаві Скотта;Preacher curl met dumbbell
bi;m;C;preacher;;Machine Bicep Curl;Сгибание рук в тренажёре;Згинання рук у тренажері;Biceps curl machine
bi;c;C;cablecurl;;Cable Bicep Curl;Сгибание рук на блоке;Згинання рук на блоці;Biceps curl met kabel
bi;c;C;cablecurl;;Cable Hammer Curl;«Молотки» с канатом на блоке;«Молотки» з канатом на блоці;Hammer curl met kabel
bi;c;C;cablecurl;1;Bayesian Cable Curl;Байесовское сгибание на блоке;Баєсове згинання на блоці;
bi;c;C;highcurl;;High Cable Curl;Сгибание рук на верхних блоках;Згинання рук на верхніх блоках;Biceps curl met hoge kabels
bi;d;C;dbcurl;;Spider Curl;Паучьи сгибания;Павучі згинання;
bi;d;C;dbcurl;;Zottman Curl;Сгибание Зоттмана;Згинання Зоттмана;
tr;c;C;pushdown;;Cable Tricep Pushdown;Разгибание рук на блоке;Розгинання рук на блоці;Triceps pushdown met kabel
tr;c;C;pushdown;;Rope Tricep Pushdown;Разгибание рук с канатом;Розгинання рук з канатом;Triceps pushdown met touw
tr;c;C;pushdown;1;Single Arm Tricep Pushdown;Разгибание одной рукой на блоке;Розгинання однією рукою на блоці;Triceps pushdown met één arm
tr;c;C;pushdown;;Reverse Grip Tricep Pushdown;Разгибание на блоке обратным хватом;Розгинання на блоці зворотним хватом;Triceps pushdown met onderhandse greep
tr;c;C;ohext;;Overhead Cable Tricep Extension;Разгибание из-за головы на блоке;Розгинання з-за голови на блоці;Triceps strekken boven het hoofd
tr;d;C;ohext;;Overhead Dumbbell Tricep Extension;Разгибание из-за головы с гантелью;Розгинання з-за голови з гантеллю;Triceps strekken boven het hoofd met dumbbell
tr;d;C;ohext;1;Single Arm Overhead Extension;Разгибание из-за головы одной рукой;Розгинання з-за голови однією рукою;Triceps strekken boven het hoofd met één arm
tr;b;B;bench;;Skull Crusher;Французский жим лёжа;Французький жим лежачи;
tr;d;C;bench;;Dumbbell Skull Crusher;Французский жим с гантелями;Французький жим з гантелями;Skull crusher met dumbbells
tr;b;A;bench;;Close Grip Bench Press;Жим лёжа узким хватом;Жим лежачи вузьким хватом;Bankdrukken met smalle greep
tr;s;B;bench;;Smith Machine Close Grip Press;Жим узким хватом в Смите;Жим вузьким хватом у Сміті;Smal bankdrukken in Smith machine
tr;d;C;kick;1;Tricep Kickback;Разгибание руки в наклоне;Розгинання руки в нахилі;
tr;c;C;kick;1;Cable Tricep Kickback;Разгибание в наклоне на блоке;Розгинання в нахилі на блоці;Tricep kickback met kabel
tr;w;B;dip;;Tricep Dip;Отжимания на брусьях на трицепс;Віджимання на брусах на трицепс;Dips voor triceps
tr;m;B;dip;;Assisted Dip;Брусья в гравитроне;Бруси в гравітроні;Dips met ondersteuning
tr;m;B;dip;;Machine Dip;Отжимания в тренажёре сидя;Віджимання в тренажері сидячи;Dip machine
tr;w;B;dip;;Bench Dip;Обратные отжимания от скамьи;Зворотні віджимання від лави;Dips op een bank
tr;w;B;pushup;;Diamond Push Up;Отжимания узким хватом;Віджимання вузьким хватом;
tr;m;C;trim;;Machine Tricep Extension;Разгибание рук в тренажёре;Розгинання рук у тренажері;Triceps extension machine
fo;b;D;wrist;;Barbell Wrist Curl;Сгибание запястий со штангой;Згинання зап’ясть зі штангою;Polscurl met halterstang
fo;b;D;wrist;;Reverse Wrist Curl;Разгибание запястий со штангой;Розгинання зап’ясть зі штангою;Omgekeerde polscurl
fo;d;D;wrist;;Dumbbell Wrist Curl;Сгибание запястий с гантелями;Згинання зап’ясть з гантелями;Polscurl met dumbbells
fo;b;C;dbcurl;;Reverse Barbell Curl;Подъём штанги обратным хватом;Підйом штанги зворотним хватом;Reverse curl met halterstang
fo;w;S;hang0;;Dead Hang;Вис на перекладине;Вис на перекладині;
fo;p;S;shrug;;Plate Pinch Hold;Удержание блинов пальцами;Утримання дисків пальцями;Schijven vasthouden met vingers
qu;b;A;squat;;Barbell Back Squat;Приседания со штангой;Присідання зі штангою;Squat met halterstang
qu;b;A;squat;;Barbell Front Squat;Фронтальные приседания;Фронтальні присідання;Front squat
qu;b;A;squat;;Pause Squat;Приседания с паузой;Присідання з паузою;Squat met pauze
qu;b;A;squat;;Box Squat;Приседания на ящик;Присідання на ящик;
qu;s;A;squat;;Smith Machine Squat;Приседания в Смите;Присідання у Сміті;Squat in Smith machine
qu;d;B;squat;;Goblet Squat;Приседания с гантелью у груди;Присідання з гантеллю біля грудей;
qu;d;B;squat;;Dumbbell Squat;Приседания с гантелями;Присідання з гантелями;Squat met dumbbells
qu;m;A;squat;;Hack Squat;Гакк-приседания;Гак-присідання;
qu;m;A;squat;;Pendulum Squat;Приседания в маятнике;Присідання в маятнику;
qu;m;A;squat;;V Squat;Приседания в V-тренажёре;Присідання у V-тренажері;
qu;m;A;legpress;;Leg Press;Жим ногами;Жим ногами;
qu;m;B;legpress;1;Single Leg Press;Жим одной ногой;Жим однією ногою;Leg press met één been
qu;m;C;legext;;Leg Extension;Разгибание ног;Розгинання ніг;
qu;m;C;legext;1;Single Leg Extension;Разгибание одной ноги;Розгинання однієї ноги;Leg extension met één been
qu;d;B;lunge;1;Bulgarian Split Squat;Болгарские выпады;Болгарські випади;
qu;s;B;lunge;1;Smith Machine Split Squat;Выпады на месте в Смите;Випади на місці у Сміті;Split squat in Smith machine
qu;d;B;lunge;1;Dumbbell Lunge;Выпады с гантелями;Випади з гантелями;Lunges met dumbbells
qu;d;B;lunge;1;Walking Lunge;Выпады в ходьбе;Випади в ходьбі;Lopende lunges
qu;d;B;lunge;1;Reverse Lunge;Обратные выпады;Зворотні випади;Achterwaartse lunge
qu;b;B;lunge;1;Barbell Lunge;Выпады со штангой;Випади зі штангою;Lunges met halterstang
qu;d;B;stepup;1;Step Up;Зашагивания на ящик;Зашагування на ящик;
qu;w;B;squat;;Bodyweight Squat;Приседания без веса;Присідання без ваги;Squat zonder gewicht
qu;w;B;squat;;Sissy Squat;Сисси-приседания;Сісі-присідання;
qu;w;S;wallsit;;Wall Sit;Стульчик у стены;Стільчик біля стіни;Muurzit
qu;w;B;jump;;Jump Squat;Приседания с прыжком;Присідання зі стрибком;Squat met sprong
ha;b;A;deadlift;;Romanian Deadlift;Румынская тяга;Румунська тяга;
ha;d;B;deadlift;;Dumbbell Romanian Deadlift;Румынская тяга с гантелями;Румунська тяга з гантелями;Romanian deadlift met dumbbells
ha;d;B;deadlift;1;Single Leg Romanian Deadlift;Румынская тяга на одной ноге;Румунська тяга на одній нозі;Romanian deadlift op één been
ha;b;A;deadlift;;Stiff Leg Deadlift;Тяга на прямых ногах;Тяга на прямих ногах;Deadlift met gestrekte benen
ha;m;C;legcurl;;Leg Curl;Сгибание ног;Згинання ніг;
ha;m;C;legcurl;;Lying Leg Curl;Сгибание ног лёжа;Згинання ніг лежачи;Liggende leg curl
ha;m;C;seatcurl;;Seated Leg Curl;Сгибание ног сидя;Згинання ніг сидячи;Zittende leg curl
ha;m;C;legcurl;1;Single Leg Curl;Сгибание одной ноги;Згинання однієї ноги;Leg curl met één been
ha;w;B;nordic;;Nordic Curl;Нордические сгибания;Нордичні згинання;
ha;p;B;ballcurl;;Stability Ball Leg Curl;Сгибание ног на фитболе;Згинання ніг на фітболі;Leg curl op fitnessbal
ha;c;C;deadlift;;Cable Pull Through;Тяга блока между ног;Тяга блока між ногами;
gl;b;A;thrust;;Barbell Hip Thrust;Ягодичный мост со штангой;Сідничний міст зі штангою;Hip thrust met halterstang
gl;m;B;thrust;;Machine Hip Thrust;Ягодичный мост в тренажёре;Сідничний міст у тренажері;Hip thrust machine
gl;s;B;thrust;;Smith Machine Hip Thrust;Ягодичный мост в Смите;Сідничний міст у Сміті;Hip thrust in Smith machine
gl;d;B;thrust;;Dumbbell Hip Thrust;Ягодичный мост с гантелью;Сідничний міст з гантеллю;Hip thrust met dumbbell
gl;w;C;thrust;;Glute Bridge;Ягодичный мостик на полу;Сідничний місток на підлозі;
gl;w;C;thrust;1;Single Leg Glute Bridge;Мостик на одной ноге;Місток на одній нозі;Glute bridge op één been
gl;c;C;gkick;1;Cable Glute Kickback;Отведение ноги назад на блоке;Відведення ноги назад на блоці;Kickback met kabel
gl;m;C;gkick;1;Machine Glute Kickback;Отведение ноги назад в тренажёре;Відведення ноги назад у тренажері;Glute kickback machine
gl;m;C;abduct;;Hip Abduction Machine;Разведение ног в тренажёре;Розведення ніг у тренажері;Abductor machine
gl;m;C;adduct;;Hip Adduction Machine;Сведение ног в тренажёре;Зведення ніг у тренажері;Adductor machine
gl;c;C;cableabd;1;Cable Hip Abduction;Отведение ноги в сторону на блоке;Відведення ноги вбік на блоці;Heupabductie met kabel
gl;b;A;deadlift;;Sumo Deadlift;Становая тяга сумо;Станова тяга сумо;
gl;d;B;squat;;Sumo Squat;Приседания сумо с гантелью;Присідання сумо з гантеллю;
gl;d;B;lunge;1;Curtsy Lunge;Выпады накрест;Випади навхрест;
gl;d;B;sidelunge;1;Side Lunge;Боковые выпады;Бокові випади;Zijwaartse lunge
gl;k;B;kb;;Kettlebell Swing;Махи гирей;Махи гирею;
ca;m;D;calf;;Standing Calf Raise;Подъёмы на носки стоя;Підйоми на носки стоячи;Staand kuitheffen
ca;m;D;seatcalf;;Seated Calf Raise;Подъёмы на носки сидя;Підйоми на носки сидячи;Zittend kuitheffen
ca;m;D;legpress;;Leg Press Calf Raise;Подъёмы на носки в жиме ногами;Підйоми на носки в жимі ногами;Kuitheffen op leg press
ca;s;D;calf;;Smith Machine Calf Raise;Подъёмы на носки в Смите;Підйоми на носки у Сміті;Kuitheffen in Smith machine
ca;d;D;calf;;Dumbbell Standing Calf Raise;Подъёмы на носки с гантелями;Підйоми на носки з гантелями;Kuitheffen met dumbbells
ca;d;D;calf;1;Single Leg Calf Raise;Подъёмы на носок одной ноги;Підйоми на носок однієї ноги;Kuitheffen op één been
ca;w;D;tib;;Tibialis Raise;Подъёмы носков у стены;Підйоми носків біля стіни;
co;c;D;crunch;;Cable Crunch;Скручивания на блоке;Скручування на блоці;Buikcrunch met kabel
co;m;D;crunchm;;Machine Crunch;Скручивания в тренажёре;Скручування в тренажері;Crunch machine
co;w;D;crunch2;;Crunch;Скручивания лёжа;Скручування лежачи;
co;w;D;crunch2;;Decline Crunch;Скручивания на наклонной;Скручування на похилій;Crunch op aflopende bank
co;w;D;crunch2;;Bicycle Crunch;Велосипед лёжа;Велосипед лежачи;Fietscrunch
co;w;D;legraise;;Reverse Crunch;Обратные скручивания;Зворотні скручування;
co;w;D;crunch2;;Sit Up;Подъёмы туловища;Підйоми тулуба;
co;w;D;hang;;Hanging Leg Raise;Подъёмы ног в висе;Підйоми ніг у висі;Benen heffen aan de stang
co;w;D;hang;;Hanging Knee Raise;Подъёмы коленей в висе;Підйоми колін у висі;Knieën heffen aan de stang
co;w;D;hang;;Captains Chair Leg Raise;Подъёмы ног в упоре;Підйоми ніг в упорі;Benen heffen in steun
co;w;D;legraise;;Lying Leg Raise;Подъёмы ног лёжа;Підйоми ніг лежачи;Liggend benen heffen
co;w;S;plank;;Plank;Планка;Планка;
co;w;S;sideplank;1;Side Plank;Боковая планка;Бокова планка;Zijplank
co;w;S;legraise;;Hollow Body Hold;Удержание «лодочки»;Утримання «човника»;
co;p;B;wheel;;Ab Wheel Rollout;Ролик для пресса;Ролик для преса;
co;w;D;legraise;1;Dead Bug;«Мёртвый жук»;«Мертвий жук»;
co;w;D;birddog;1;Bird Dog;«Птица-собака»;«Птах-собака»;
co;w;S;climber;;Mountain Climber;«Скалолаз»;«Скелелаз»;
co;p;D;crunch2;;Russian Twist;Русские скручивания;Російські скручування;
co;c;C;chop;1;Cable Woodchop;«Дровосек» на блоке;«Дроворуб» на блоці;Woodchop met kabel
co;c;C;pallof;1;Pallof Press;Жим Паллофа;Жим Палофа;
co;m;C;torso;1;Machine Torso Rotation;Повороты корпуса в тренажёре;Повороти корпуса в тренажері;Rompdraaien op machine
co;d;D;shrug;1;Dumbbell Side Bend;Наклоны в сторону с гантелью;Нахили вбік з гантеллю;Zijwaarts buigen met dumbbell
fu;d;S;shrug;;Farmers Walk;Прогулка фермера;Прогулянка фермера;
fu;b;A;deadlift;;Power Clean;Взятие на грудь;Взяття на груди;
fu;b;A;deadlift;;Hang Clean;Взятие на грудь с виса;Взяття на груди з вису;
fu;b;A;ohp;;Clean And Press;Взятие и жим штанги;Взяття і жим штанги;
fu;b;B;ohp;;Barbell Thruster;Трастер со штангой;Трастер зі штангою;Thruster met halterstang
fu;d;B;ohp;;Dumbbell Thruster;Трастер с гантелями;Трастер з гантелями;Thruster met dumbbells
fu;b;A;deadlift;;Trap Bar Deadlift;Тяга с трэп-грифом;Тяга з треп-грифом;
fu;k;B;squat;;Kettlebell Goblet Squat;Приседания с гирей у груди;Присідання з гирею біля грудей;Goblet squat met kettlebell
fu;k;B;ohp;1;Kettlebell Clean And Press;Взятие и жим гири;Взяття і жим гирі;
fu;k;B;ohp;1;Kettlebell Snatch;Рывок гири;Ривок гирі;
fu;k;B;ohp;1;Turkish Get Up;Турецкий подъём;Турецький підйом;
fu;p;S;ropes;;Battle Ropes;Канаты;Канати;
fu;p;S;sled;;Sled Push;Толкание саней;Штовхання саней;Slee duwen
fu;p;D;ball;;Medicine Ball Slam;Броски мяча в пол;Кидки м’яча в підлогу;
fu;p;D;ball;;Wall Ball;Броски мяча в стену;Кидки м’яча в стіну;
fu;w;D;pushup;;Burpee;Бёрпи;Берпі;
fu;w;D;boxjump;;Box Jump;Прыжки на ящик;Стрибки на ящик;
cr;m;T;cardio;;Treadmill Walk;Ходьба на дорожке;Ходьба на доріжці;Wandelen op loopband
cr;m;T;cardio;;Treadmill Incline Walk;Ходьба в горку на дорожке;Ходьба вгору на доріжці;Wandelen op schuine loopband
cr;m;T;cardio;;Treadmill Run;Бег на дорожке;Біг на доріжці;Hardlopen op loopband
cr;m;T;cardio;;Elliptical;Эллипс;Еліпс;Crosstrainer
cr;m;T;bike;;Stationary Bike;Велотренажёр;Велотренажер;Hometrainer
cr;m;T;bike;;Recumbent Bike;Велотренажёр с опорой для спины;Велотренажер з опорою для спини;Ligfiets
cr;m;T;bike;;Air Bike;Аэробайк;Аеробайк;
cr;m;T;rower;;Rowing Machine;Гребной тренажёр;Гребний тренажер;Roeimachine
cr;m;T;stairs;;Stair Climber;Лестница-тренажёр;Сходи-тренажер;Trappenloper
cr;m;T;ski;;Ski Machine;Лыжный тренажёр;Лижний тренажер;Skimachine
cr;p;T;rope;;Jump Rope;Скакалка;Скакалка;Touwtjespringen
`;
  /* sets, reps from, reps to, rest */
  var DOSE = { A: [3, 6, 10, 150], B: [3, 8, 12, 90], C: [3, 10, 15, 60], D: [3, 12, 20, 45], S: [3, 20, 60, 60], T: [1, 10, 30, 60] };
  window.LIB = DATA.trim().split("\n").map(function (l) {
    var c = l.split(";"), d = DOSE[c[2]];
    return { group: c[0], eq: c[1], pic: c[3], side: !!c[4], name: c[5], ru: c[6], uk: c[7], nl: c[8] || c[5], sets: d[0], min: d[1], max: d[2], rest: d[3], unit: c[2] === "S" ? "s" : c[2] === "T" ? "min" : "" };
  });
  window.LIBMAP = {};
  LIB.forEach(function (e) { LIBMAP[e.name] = e; EX.uk[e.name] = EX.uk[e.name] || e.uk; EX.nl[e.name] = EX.nl[e.name] || e.nl; });
  window.GROUPS = {
    ch: ["Chest", "Грудь", "Груди", "Borst"], ba: ["Back", "Спина", "Спина", "Rug"], sh: ["Shoulders", "Плечи", "Плечі", "Schouders"], bi: ["Biceps", "Бицепс", "Біцепс", "Biceps"],
    tr: ["Triceps", "Трицепс", "Трицепс", "Triceps"], fo: ["Forearms", "Предплечья", "Передпліччя", "Onderarmen"], qu: ["Quads", "Квадрицепс", "Квадрицепс", "Quadriceps"], ha: ["Hamstrings", "Бицепс бедра", "Біцепс стегна", "Hamstrings"],
    gl: ["Glutes", "Ягодицы", "Сідниці", "Billen"], ca: ["Calves", "Икры", "Литки", "Kuiten"], co: ["Core", "Пресс", "Прес", "Buik"], fu: ["Full body", "Всё тело", "Усе тіло", "Hele lichaam"], cr: ["Cardio", "Кардио", "Кардіо", "Cardio"]
  };
  window.EQUIP = {
    b: ["Barbell", "Штанга", "Штанга", "Halterstang"], d: ["Dumbbells", "Гантели", "Гантелі", "Dumbbells"], c: ["Cable", "Блок", "Блок", "Kabel"], m: ["Machine", "Тренажёр", "Тренажер", "Machine"],
    s: ["Smith machine", "Смит", "Сміт", "Smith machine"], k: ["Kettlebell", "Гиря", "Гиря", "Kettlebell"], w: ["Bodyweight", "Свой вес", "Власна вага", "Lichaamsgewicht"], p: ["Other gear", "Другое", "Інше", "Ander materiaal"]
  };
})();
