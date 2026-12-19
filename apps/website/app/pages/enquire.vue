<script setup lang="ts">
const form = reactive({
  name: '',
  email: '',
  company: '',
  message: '',
})
const acknowledgement = ref('')
const errorMessage = ref('')

async function onSubmit() {
  errorMessage.value = ''
  try {
    const result = await submitEnquiry({
      name: form.name,
      email: form.email,
      message: form.message,
      ...(form.company ? { company: form.company } : {}),
    })
    acknowledgement.value = `Thank you. Your enquiry was received (${result.id}).`
  } catch {
    errorMessage.value = 'We could not send that enquiry. Please try again.'
  }
}
</script>

<template>
  <section class="enquire">
    <p class="brand-mark">Wholesale and visits</p>
    <h1>Enquire</h1>
    <p class="lede">Send a note and the estate team will follow up. This form talks only to the public catalogue API.</p>
    <form @submit.prevent="onSubmit">
      <label>Name <input v-model="form.name" name="name" required></label>
      <label>Email <input v-model="form.email" name="email" type="email" required></label>
      <label>Company <input v-model="form.company" name="company"></label>
      <label>Message <textarea v-model="form.message" name="message" rows="5" required /></label>
      <button type="submit">Send enquiry</button>
    </form>
    <p v-if="acknowledgement" class="ack">{{ acknowledgement }}</p>
    <p v-if="errorMessage">{{ errorMessage }}</p>
  </section>
</template>
