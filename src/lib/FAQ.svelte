<script lang="ts">
  let openIndex = $state<number | null>(0);

  const faqs = [
    {
      q: 'Berapa lama proses deploy server hingga aktif?',
      a: 'Proses deploy berjalan otomatis melalui sistem portal kami. Setelah pembayaran terverifikasi otomatis (biasanya instan via QRIS/VA), server virtual Anda akan siap dalam kurun waktu kurang dari 60 detik.'
    },
    {
      q: 'Apakah harga sudah termasuk IP Publik Dedicated?',
      a: 'Ya, semua paket VPS kami sudah menyertakan 1 alamat IPv4 Publik Dedicated secara gratis tanpa biaya tambahan setiap bulannya.'
    },
    {
      q: 'Metode pembayaran apa saja yang didukung?',
      a: 'Kami menerima berbagai metode pembayaran otomatis di Indonesia: QRIS (GoPay, OVO, Dana, ShopeePay, LinkAja), Virtual Account bank (BCA, Mandiri, BNI, BRI, Permata), dan Transfer Bank manual.'
    },
    {
      q: 'Bisakah saya melakukan upgrade spesifikasi nantinya?',
      a: 'Tentu bisa! Anda dapat melakukan resize CPU, RAM, atau kapasitas storage kapan saja langsung dari portal manajemen tanpa kehilangan data yang sudah ada.'
    },
    {
      q: 'Apakah ada proteksi terhadap serangan DDoS?',
      a: 'Ya, seluruh jaringan kami secara default diproteksi oleh sistem mitigasi DDoS otomatis hingga 10 Gbps untuk melindungi server Anda dari downtime akibat serangan siber.'
    }
  ];

  function toggle(idx: number) {
    openIndex = openIndex === idx ? null : idx;
  }
</script>

<section id="faq" class="faq-section">
  <div class="container max-w-800">
    <div class="header-center">
      <span class="section-tag">PERTANYAAN UMUM</span>
      <h2 class="section-title">Frequently Asked Questions</h2>
      <p class="section-desc">Jawaban atas pertanyaan seputar layanan dan operasional cloud VPS kami.</p>
    </div>

    <div class="faq-list">
      {#each faqs as item, idx}
        <div class="faq-card {openIndex === idx ? 'expanded' : ''}">
          <button class="faq-question" onclick={() => toggle(idx)}>
            <span>{item.q}</span>
            <span class="faq-arrow">{openIndex === idx ? '−' : '+'}</span>
          </button>
          {#if openIndex === idx}
            <div class="faq-answer">
              <p>{item.a}</p>
            </div>
          {/if}
        </div>
      {/each}
    </div>
  </div>
</section>

<style>
  .faq-section {
    padding: 80px 0;
  }

  .max-w-800 {
    max-width: 800px;
    margin: 0 auto;
  }

  .header-center {
    text-align: center;
    margin-bottom: 40px;
  }

  .faq-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .faq-card {
    background: rgba(14, 18, 30, 0.7);
    border: 1px solid var(--border-subtle);
    border-radius: 12px;
    overflow: hidden;
    transition: all 0.2s;
  }

  .faq-card.expanded {
    border-color: rgba(139, 92, 246, 0.4);
    background: rgba(18, 24, 40, 0.85);
  }

  .faq-question {
    width: 100%;
    padding: 18px 20px;
    background: transparent;
    border: none;
    color: #ffffff;
    font-size: 15px;
    font-weight: 600;
    text-align: left;
    display: flex;
    justify-content: space-between;
    align-items: center;
    cursor: pointer;
  }

  .faq-arrow {
    font-size: 18px;
    color: var(--primary-light);
    font-weight: 700;
    margin-left: 12px;
  }

  .faq-answer {
    padding: 0 20px 18px;
    color: var(--text-secondary);
    font-size: 13.5px;
    line-height: 1.6;
  }
</style>
