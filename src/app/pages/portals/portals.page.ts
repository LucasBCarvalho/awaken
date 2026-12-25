import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController, IonContent, IonIcon } from '@ionic/angular';
import { Rank } from '../../core/models';
import { PORTALS, PORTAL_BREAK_DAMAGE, PORTAL_DAYS, PORTAL_LIST, portalHp } from '../../core/portals';
import { GameStore } from '../../core/game.store';
import { RANKS, RARITY, daysBetween, nextRank, rankIndex } from '../../core/rules';
import { SystemWindowComponent } from '../../shared/system-window.component';
import { FoeArtComponent } from '../../shared/foe-art.component';
import { StatBarComponent } from '../../shared/stat-bar.component';
import { RankBadgeComponent } from '../../shared/rank-badge.component';

@Component({
  selector: 'aw-portals',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonContent, IonIcon, SystemWindowComponent, RankBadgeComponent, FoeArtComponent, StatBarComponent],
  template: `
    <ion-content>
      <div class="page top">
        <h1 class="page-title">Portais</h1>

        @if (s().portal; as p) {
          <section class="arena" [style.--pc]="defs[p.rank].color" aria-label="Portal em andamento">
            <div class="ahead">
              <aw-rank-badge [rank]="p.rank" [size]="40" />
              <div><b class="display">{{ defs[p.rank].name }}</b><small>{{ daysLeft() }}</small></div>
            </div>
            <div class="stage" [class.big]="foe()!.boss">
              <div class="vortex glow-fx" aria-hidden="true"></div>
              @for (hp of [foe()!.hp]; track hp) {
                <aw-foe-art class="shake" [kind]="foe()!.kind" [boss]="foe()!.boss" [size]="foe()!.boss ? 300 : 150" [art]="foe()!.boss ? defs[p.rank].bossArt : null" [color]="defs[p.rank].color" />
              }
            </div>
            <div class="fname display">@if (foe()!.boss) { <span class="tag">CHEFE</span> }{{ foe()!.name }}</div>
            <aw-stat-bar kind="hp" label="HP" [value]="foe()!.hp" [max]="foe()!.maxHp" [showText]="true" />
            <ol class="floors" [attr.aria-label]="'Andar ' + (p.floor + 1) + ' de ' + p.foes.length">
              @for (f of p.foes; track $index; let i = $index) {
                <li [class.down]="i < p.floor" [class.cur]="i === p.floor" [class.boss]="f.boss"><ion-icon [name]="i < p.floor ? 'checkmark' : f.boss ? 'skull' : 'ellipse'" /></li>
              }
            </ol>
            @if (p.lastHit; as h) { <p class="c sm muted">Último golpe: <b class="hitc">{{ h.damage }}{{ h.crit ? ' (crítico)' : '' }}</b> em {{ h.foe }}</p> }
            <button class="btn block" type="button" (click)="goMissions()">Atacar com missões</button>
            <p class="c sm muted">Cada missão concluída causa dano. Diária perdida vira contra-ataque.</p>
          </section>
        } @else {
          <div class="section-label">Portais abertos</div>
          <p class="muted sm entry">{{ store.freePortal() ? 'Você tem 1 entrada grátis nesta semana.' : 'Entrada grátis usada. Renova na segunda.' }} Prazo: 7 dias. Chaves Rank E: <b>{{ store.portalKeys() }}</b></p>
          @for (d of portals; track d.rank) {
            <div class="gate" [class.locked]="idx(d.rank) > idx(s().rank)" [style.--pc]="d.color">
              <div class="vortex sm glow-fx" aria-hidden="true"></div>
              <div class="ginfo">
                <b class="display">{{ d.name }}</b>
                <small>Rank {{ d.rank }} · {{ d.foes.length }} andares · {{ hp(d) }} HP</small>
                <small>+{{ d.xp }} XP · +{{ d.gold }} ouro · item {{ rarity[d.loot].label.toLowerCase() }}+</small>
              </div>
              @if (idx(d.rank) > idx(s().rank)) {
                <span class="chip"><ion-icon name="lock-closed" /> Rank {{ d.rank }}</span>
              } @else if (store.freePortal()) {
                <button class="btn enter" type="button" (click)="enter(d.rank)">Entrar</button>
              } @else if (d.rank === 'E' && store.portalKeys() > 0) {
                <button class="btn enter" type="button" (click)="enter(d.rank)"><ion-icon name="key" /> Usar</button>
              } @else {
                <span class="chip">Fechado</span>
              }
            </div>
          }
        }

        <div class="section-label">Exame de Promoção</div>
        @if (next(); as nr) {
          <aw-system-window header="EXAME DE PROMOÇÃO" tone="violet" [animate]="false">
            <div class="exam-head">
              <aw-rank-badge [rank]="s().rank" [size]="48" />
              <ion-icon name="chevron-forward" class="arrow" />
              <aw-rank-badge [rank]="nr.rank" [size]="48" />
            </div>
            @switch (examState()) {
              @case ('locked') {
                <p class="c">Requer nível <b>{{ nr.minLevel }}</b>. Você está no nível {{ s().level }}.</p>
                <div class="lvbar"><i [style.transform]="'scaleX(' + lvRatio() + ')'"></i></div>
              }
              @case ('ready') {
                <p class="c">Desafio de 7 dias: <b>100% das Diárias</b> todos os dias + <b>1 missão Épica</b>.<br /><span class="muted">Falhar não tira nada; você pode tentar de novo em 3 dias.</span></p>
                <button class="btn block" type="button" (click)="store.startExam()">Iniciar Exame</button>
              }
              @case ('active') {
                <div class="exam-days">
                  @for (d of [0, 1, 2, 3, 4, 5, 6]; track d) {
                    <i [class.ok]="d < s().exam!.perfectDays"></i>
                  }
                </div>
                <p class="c num">{{ s().exam!.perfectDays }}/7 dias perfeitos</p>
                <p class="c">Missão Épica: @if (s().exam!.epicDone) { <b class="ok">concluída</b> } @else { <b class="pend">pendente</b> (veja em Avulsas) }</p>
              }
              @case ('cooldown') {
                <p class="c">Nova tentativa disponível em <b>{{ retry() }}</b>.</p>
              }
            }
            <p class="muted sm c">Desbloqueia: {{ nr.unlock }}</p>
          </aw-system-window>
        } @else {
          <aw-system-window header="RANK MÁXIMO" tone="gold"><p class="c">Você alcançou o Rank S.</p></aw-system-window>
        }

        <div class="section-label">Ranks</div>
        <div class="ranks">
          @for (r of ranks; track r.rank) {
            <div class="rk" [class.cur]="r.rank === s().rank" [class.past]="idx(r.rank) < idx(s().rank)">
              <aw-rank-badge [rank]="r.rank" [size]="38" />
              <div><b>Rank {{ r.rank }}</b><span class="muted sm"> &middot; nível {{ r.minLevel }}+</span><br /><small class="muted">{{ r.unlock }}</small></div>
            </div>
          }
        </div>
      </div>
    </ion-content>
  `,
  styles: `
    .top { padding-top: calc(env(safe-area-inset-top) + 12px); }
    .c { text-align: center; line-height: 1.5; margin: 8px 0; } .sm { font-size: .78rem; }
    .exam-head { display: flex; align-items: center; justify-content: center; gap: 14px; margin-bottom: 6px; }
    .arrow { font-size: 1.4rem; color: #b48cff; }
    .lvbar { height: 6px; border-radius: 3px; background: rgba(123,63,228,.18); overflow: hidden; margin: 8px 0; }
    .lvbar i { display: block; height: 100%; transform-origin: left; background: linear-gradient(90deg, #3a1c71, #9d7bff); }
    .exam-days { display: flex; gap: 6px; justify-content: center; margin: 10px 0 4px; }
    .exam-days i { width: 30px; height: 30px; border-radius: 6px; border: 1px solid rgba(123,63,228,.5); background: rgba(123,63,228,.08); }
    .exam-days i.ok { background: #7b3fe4; box-shadow: 0 0 10px #7b3fe4; }
    .ok { color: var(--success); } .pend { color: var(--gold); }
    .arena { padding: 16px; border-radius: 16px; border: 1px solid color-mix(in srgb, var(--pc) 55%, transparent);
      background: radial-gradient(circle at 50% 34%, color-mix(in srgb, var(--pc) 22%, transparent), transparent 60%), var(--bg-surface); }
    .ahead { display: flex; align-items: center; gap: 12px; } .ahead small { display: block; color: var(--gold); font-size: .8rem; }
    .stage { position: relative; height: 210px; display: grid; place-items: center; }
    .stage.big { height: 310px; } .stage.big .vortex { display: none; }
    .stage > * { grid-area: 1 / 1; }
    .stage .vortex { width: 180px; height: 210px; opacity: .35; }
    .shake { animation: shake .5s ease both; }
    @keyframes shake { 15% { transform: translateX(-12px) scale(1.05); } 35% { transform: translateX(10px); } 55% { transform: translateX(-6px); } 75% { transform: translateX(3px); } }
    .fname { text-align: center; font-size: 1.25rem; font-weight: 700; margin-bottom: 8px; }
    .tag { margin-right: 8px; padding: 2px 8px; border-radius: 6px; font-size: .75rem; vertical-align: middle; background: var(--danger-red); color: #fff; }
    .floors { list-style: none; display: flex; justify-content: center; gap: 10px; margin: 14px 0; padding: 0; }
    .floors li { width: 34px; height: 34px; border-radius: 8px; display: grid; place-items: center; border: 1px solid var(--line); color: var(--text-muted); font-size: .7rem; }
    .floors .boss { font-size: 1.1rem; } .floors .cur { border-color: var(--pc); color: var(--pc); box-shadow: 0 0 12px color-mix(in srgb, var(--pc) 45%, transparent); }
    .floors .down { background: rgba(61,220,151,.15); border-color: var(--success); color: var(--success); font-size: 1.1rem; }
    .hitc { color: #ff8095; }
    .entry { margin: 0 2px 10px; }
    .gate { display: flex; align-items: center; gap: 12px; padding: 12px; margin-bottom: 8px; border-radius: 14px; background: var(--bg-surface); border: 1px solid color-mix(in srgb, var(--pc) 40%, transparent); }
    .gate.locked { opacity: .5; }
    .ginfo { flex: 1; min-width: 0; } .ginfo b { letter-spacing: .04em; } .ginfo small { display: block; color: var(--text-muted); font-size: .76rem; line-height: 1.4; }
    .enter { min-height: 44px; padding: 0 14px; font-size: .88rem; }
    .vortex { flex: none; width: 70px; height: 96px; border-radius: 50%;
      background: radial-gradient(ellipse, rgba(166,240,255,.9), color-mix(in srgb, var(--pc) 70%, transparent) 30%, rgba(123,63,228,.5) 55%, transparent 72%);
      animation: v 4s ease-in-out infinite; }
    .vortex.sm { width: 38px; height: 54px; }
    @keyframes v { 50% { transform: scale(1.08) rotate(4deg); } }
    .ranks { display: flex; flex-direction: column; gap: 8px; }
    .rk { display: flex; gap: 12px; align-items: center; padding: 10px 12px; border-radius: 12px; background: var(--bg-surface); border: 1px solid rgba(47,139,255,.12); }
    .rk.cur { border-color: var(--system-glow); box-shadow: 0 0 14px rgba(47,139,255,.25); }
    .rk.past { opacity: .55; }
  `,
})
export class PortalsPage {
  protected readonly store = inject(GameStore);
  private readonly alerts = inject(AlertController);
  private readonly router = inject(Router);
  readonly s = this.store.state;
  readonly ranks = RANKS;
  readonly next = computed(() => nextRank(this.s().rank));
  readonly defs = PORTALS;
  readonly portals = PORTAL_LIST;
  readonly rarity = RARITY;
  readonly hp = portalHp;
  readonly foe = computed(() => {
    const p = this.s().portal;
    return p ? p.foes[p.floor] : null;
  });
  readonly daysLeft = computed(() => {
    const p = this.s().portal;
    const n = p ? daysBetween(this.store.today(), p.deadline) + 1 : 0;
    return n <= 1 ? 'Último dia antes de romper' : `Rompe em ${n} dias`;
  });
  readonly lvRatio = computed(() => {
    const nr = this.next();
    return nr ? Math.min(1, this.s().level / nr.minLevel) : 1;
  });
  readonly examState = computed<'locked' | 'ready' | 'active' | 'cooldown'>(() => {
    const s = this.s();
    const nr = this.next();
    if (!nr || s.level < nr.minLevel) return 'locked';
    if (s.exam?.status === 'active') return 'active';
    if (s.exam?.status === 'failed' && s.exam.retryAfter && s.exam.retryAfter > this.store.today()) return 'cooldown';
    return 'ready';
  });
  readonly retry = computed(() => {
    const r = this.s().exam?.retryAfter;
    return r ? new Date(r + 'T12:00:00').toLocaleDateString('pt-BR') : '';
  });

  async enter(rank: Rank): Promise<void> {
    const d = PORTALS[rank];
    const a = await this.alerts.create({
      header: `Entrar em ${d.name}?`,
      message: `Você tem ${PORTAL_DAYS} dias para derrotar o chefe. Se o prazo acabar, o portal se rompe e você perde até ${PORTAL_BREAK_DAMAGE} HP.`,
      buttons: [{ text: 'Cancelar', role: 'cancel' }, { text: 'Entrar', handler: () => void this.store.enterPortal(rank) }],
    });
    await a.present();
  }

  goMissions(): void {
    this.router.navigateByUrl('/missoes');
  }

  idx(r: Parameters<typeof rankIndex>[0]): number {
    return rankIndex(r);
  }
}
